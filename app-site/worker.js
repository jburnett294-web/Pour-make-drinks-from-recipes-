// Pour's small server: accounts, shared app state, the community board and the AI proxy.
// It runs on a Cloudflare Worker with a D1 database (env.DB) and serves the app from env.ASSETS.

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
};

const COOKIE = "pour_session";
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
// Workers caps PBKDF2 at 100,000 rounds. A public release should move password
// checks to a service that can run a stronger, slower hash.
const PBKDF2_ROUNDS = 100000;
const MAX_STATE = 200000;
const MAX_COMMUNITY_RECIPE = 60000;
// A reset code lives for ten minutes and gets five tries. The email is only sent
// when the pepper and the mail sender are configured; no secret means no reset.
const RESET_CODE_MS = 10 * 60 * 1000;
const RESET_CODE_TRIES = 5;
const RESET_REQUEST_GAP_MS = 60 * 1000;
const RESET_SENT_MESSAGE = "If that email has an account, a security code is on its way.";


// D1 reads one complete statement per line, so every statement stays on its own line.
const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, handle TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password TEXT NOT NULL, created_at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id)",
  "CREATE TABLE IF NOT EXISTS password_resets (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, code_hash TEXT NOT NULL, expires_at INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, used INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS password_resets_user ON password_resets(user_id)",
  "CREATE TABLE IF NOT EXISTS user_state (user_id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS community (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, name TEXT NOT NULL, recipe TEXT NOT NULL, created_at INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS community_created ON community(created_at DESC)",
  "CREATE TABLE IF NOT EXISTS hearts (user_id TEXT NOT NULL, drink_id TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (user_id, drink_id))",
  "CREATE TABLE IF NOT EXISTS downloads (user_id TEXT NOT NULL, drink_id TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (user_id, drink_id))",
  "CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS together_rooms (code TEXT PRIMARY KEY, host_id TEXT NOT NULL, host_name TEXT NOT NULL, guest_id TEXT, guest_name TEXT, target TEXT, start_at INTEGER, host_ms REAL, guest_ms REAL, host_left INTEGER NOT NULL DEFAULT 0, guest_left INTEGER NOT NULL DEFAULT 0, host_score INTEGER NOT NULL DEFAULT 0, guest_score INTEGER NOT NULL DEFAULT 0, host_drinks INTEGER NOT NULL DEFAULT 0, guest_drinks INTEGER NOT NULL DEFAULT 0, host_mistakes INTEGER NOT NULL DEFAULT 0, guest_mistakes INTEGER NOT NULL DEFAULT 0, round_index INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS together_race (code TEXT NOT NULL, side TEXT NOT NULL, picks TEXT NOT NULL, wrongs INTEGER NOT NULL, order_mistakes INTEGER NOT NULL DEFAULT 0, round_index INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (code, side))",
  "CREATE TABLE IF NOT EXISTS wallets (user_id TEXT PRIMARY KEY, points INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS point_events (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, amount INTEGER NOT NULL, reason TEXT NOT NULL, created_at INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS point_events_user ON point_events(user_id)",
  "CREATE TABLE IF NOT EXISTS purchases (user_id TEXT NOT NULL, drink_id TEXT NOT NULL, price INTEGER NOT NULL, creator_id TEXT, created_at INTEGER NOT NULL, PRIMARY KEY (user_id, drink_id))",
];

const encoder = new TextEncoder();

// The Android app loads its page from https://localhost. That one origin may call
// this API from another site; every other origin is still refused.
const APP_ORIGIN = "https://localhost";

function appOrigin(request) {
  return request.headers.get("origin") === APP_ORIGIN ? APP_ORIGIN : "";
}

function corsHeaders(origin) {
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, PUT, DELETE",
    "access-control-allow-headers": "authorization, content-type",
  };
}

function withCors(response, origin) {
  if (!origin) return response;
  for (const [name, value] of Object.entries(corsHeaders(origin))) {
    response.headers.set(name, value);
  }
  return response;
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...JSON_HEADERS, ...headers },
  });
}

function toBase64Url(bytes) {
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

// Passwords are one-way hashed, never encrypted. A pepper, when configured, joins
// the password before the slow hash. The stored scheme marks whether it was used.
async function hashPassword(password, salt, pepper = "", rounds = PBKDF2_ROUNDS) {
  const source = pepper ? `${pepper}:${password}` : password;
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(source),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: encoder.encode(salt), iterations: rounds, hash: "SHA-256" },
    key,
    256,
  );
  return toBase64Url(new Uint8Array(bits));
}

function sameText(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) {
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return diff === 0;
}

async function hmacBase64Url(secret, value) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return toBase64Url(new Uint8Array(signature));
}

function passwordPepper(env) {
  return String(env.PASSWORD_PEPPER || "").trim();
}

function passwordRecord(hash, salt, peppered, rounds = PBKDF2_ROUNDS) {
  return `${peppered ? "pbkdf2p" : "pbkdf2"}$${rounds}$${salt}$${hash}`;
}

// A peppered record cannot be checked without the secret. Do not fall back:
// that would let a damaged configuration turn a strong record into a weak check.
async function checkPassword(password, stored, pepper) {
  const parts = String(stored || "").split("$");
  if (parts.length !== 4) return { ok: false };
  const scheme = parts[0];
  if (scheme !== "pbkdf2" && scheme !== "pbkdf2p") return { ok: false };
  if (scheme === "pbkdf2p" && !pepper) return { ok: false, missingPepper: true };
  const rounds = Math.min(Math.max(Number(parts[1]) || PBKDF2_ROUNDS, 10000), PBKDF2_ROUNDS);
  const actual = await hashPassword(
    password,
    parts[2],
    scheme === "pbkdf2p" ? pepper : "",
    rounds,
  );
  const ok = sameText(actual, parts[3]);
  return {
    ok,
    scheme,
    salt: parts[2],
    needsUpgrade: ok && Boolean(pepper) && scheme === "pbkdf2",
  };
}

function sixDigitCode() {
  // Rejection sampling removes the tiny modulo bias on the top of the range.
  const limit = Math.floor(0x100000000 / 1000000) * 1000000;
  const values = new Uint32Array(1);
  do {
    crypto.getRandomValues(values);
  } while (values[0] >= limit);
  return String(values[0] % 1000000).padStart(6, "0");
}

async function resetCodeHash(env, email, code) {
  const pepper = passwordPepper(env);
  if (!pepper) return "";
  return hmacBase64Url(pepper, `${email}:${code}`);
}

function resetMailConfig(env) {
  const apiKey = String(env.BREVO_API_KEY || "").trim();
  const from = String(env.RESET_FROM_EMAIL || "").trim();
  if (!apiKey || !validEmail(from)) return null;
  return { apiKey, from };
}

async function sendResetEmail(env, email, code) {
  const config = resetMailConfig(env);
  if (!config) return { ok: false, reason: "mail_not_configured" };
  const text = `Your Pour security code is ${code}.\n\nIt expires in 10 minutes. If you did not ask to reset your password, you can ignore this email.`;
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f4efe4;font-family:Arial,sans-serif;color:#102f2a"><div style="max-width:480px;margin:0 auto;padding:28px;border-radius:20px;background:#fffdf7"><p style="margin:0 0 18px;font-size:13px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#2f8f7a">Pour</p><h1 style="margin:0 0 12px;font-size:25px;line-height:1.15">Reset your password</h1><p style="margin:0 0 14px;font-size:16px">Use this security code:</p><p style="margin:0 0 18px;font-size:34px;font-weight:700;letter-spacing:8px">${code}</p><p style="margin:0 0 18px;font-size:15px;line-height:1.5">The code expires in 10 minutes.</p><p style="margin:0;font-size:13px;line-height:1.5;color:#5d6d68">If you did not ask to reset your password, you can ignore this email.</p></div></body></html>`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": config.apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: "Pour", email: config.from },
        to: [{ email }],
        subject: "Your Pour security code",
        textContent: text,
        htmlContent: html,
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      console.error("Pour reset email failed", response.status);
      return { ok: false, reason: `status_${response.status}` };
    }
    return { ok: true };
  } catch (error) {
    console.error("Pour reset email failed", error instanceof Error ? error.name : "unknown");
    return { ok: false, reason: "network" };
  } finally {
    clearTimeout(timer);
  }
}

function parseCookies(header) {
  const out = Object.create(null);
  if (!header) return out;
  for (const part of header.split(";")) {
    const at = part.indexOf("=");
    if (at < 0) continue;
    out[part.slice(0, at).trim()] = part.slice(at + 1).trim();
  }
  return out;
}

function sessionCookie(token, secure) {
  const base = `${COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(SESSION_MS / 1000)}`;
  return secure ? `${base}; Secure` : base;
}

function clearCookie(secure) {
  const base = `${COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
  return secure ? `${base}; Secure` : base;
}

function clientIp(request) {
  return (
    request.headers.get("cf-connecting-ip") ||
    (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    "local"
  );
}

const buckets = new Map();

/** A small in-memory guard. It resets when the worker restarts, so it is a stop-gap, not a wall. */
function allow(key, limit, windowMs) {
  const now = Date.now();
  const recent = (buckets.get(key) || []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) {
    buckets.set(key, recent);
    return false;
  }
  recent.push(now);
  buckets.set(key, recent);
  return true;
}

function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  if (origin === APP_ORIGIN) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

async function readJson(request, limit) {
  const raw = await request.text();
  if (raw.length > limit) throw new HttpError(413, "That is too large.");
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    throw new HttpError(400, "Send valid JSON.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "Send a JSON object.");
  }
  return body;
}

let schemaReady = null;

// Columns added after the first release. Each one is tried once, so an old
// database gains them without an error and a new one already has them.
const TOGETHER_LEFT_COLUMNS = [
  "host_left INTEGER NOT NULL DEFAULT 0",
  "guest_left INTEGER NOT NULL DEFAULT 0",
  "host_score INTEGER NOT NULL DEFAULT 0",
  "guest_score INTEGER NOT NULL DEFAULT 0",
  "host_drinks INTEGER NOT NULL DEFAULT 0",
  "guest_drinks INTEGER NOT NULL DEFAULT 0",
  "host_mistakes INTEGER NOT NULL DEFAULT 0",
  "guest_mistakes INTEGER NOT NULL DEFAULT 0",
  "round_index INTEGER NOT NULL DEFAULT 0",
];
const TOGETHER_RACE_COLUMNS = ["order_mistakes INTEGER NOT NULL DEFAULT 0", "round_index INTEGER NOT NULL DEFAULT 0"];

function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = (async () => {
      for (const statement of SCHEMA) {
        await env.DB.prepare(statement).run();
      }
      for (const column of TOGETHER_LEFT_COLUMNS) {
        try {
          await env.DB.prepare(`ALTER TABLE together_rooms ADD COLUMN ${column}`).run();
        } catch {
          // The column is already there.
        }
      }
      for (const column of TOGETHER_RACE_COLUMNS) {
        try {
          await env.DB.prepare(`ALTER TABLE together_race ADD COLUMN ${column}`).run();
        } catch {
          // The column is already there.
        }
      }
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  return schemaReady;
}

async function currentUser(request, env) {
  const auth = request.headers.get("authorization") || "";
  let token = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
  if (!token) token = parseCookies(request.headers.get("cookie"))[COOKIE] || "";
  if (!token) return null;

  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    "SELECT s.user_id, s.expires_at, u.name, u.handle, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?",
  )
    .bind(tokenHash)
    .first();
  if (!row) return null;
  if (Number(row.expires_at) < Date.now()) {
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
    return null;
  }
  return { id: row.user_id, name: row.name, handle: row.handle, email: row.email };
}

async function createSession(env, userId) {
  const token = toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  const tokenHash = await sha256Hex(token);
  const now = Date.now();
  await env.DB.prepare(
    "INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
  )
    .bind(tokenHash, userId, now, now + SESSION_MS)
    .run();
  return token;
}

function publicUser(user) {
  return { id: user.id, name: user.name, handle: user.handle, email: user.email };
}

function cleanEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase().slice(0, 254) : "";
}

function cleanName(value) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, 40) : "";
}

function cleanHandle(value) {
  return typeof value === "string"
    ? value.trim().replace(/^@/, "").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20)
    : "";
}

function passwordProblem(value) {
  if (typeof value !== "string" || value.length < 8) return "Use at least 8 characters.";
  if (value.length > 200) return "Keep the password under 200 characters.";
  return "";
}

function validEmail(value) {
  return /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(value);
}

async function signUp(request, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  const ip = clientIp(request);
  if (!allow(`signup:${ip}`, 8, 10 * 60 * 1000)) {
    throw new HttpError(429, "Too many new accounts. Wait a few minutes and try again.");
  }

  const body = await readJson(request, 8192);
  const email = cleanEmail(body.email);
  const name = cleanName(body.name);
  const handle = cleanHandle(body.handle);
  const password = typeof body.password === "string" ? body.password : "";

  if (!validEmail(email)) throw new HttpError(400, "Enter a valid email address.");
  if (name.length < 1) throw new HttpError(400, "Enter your name.");
  if (handle.length < 3) throw new HttpError(400, "Pick a handle with at least 3 letters.");
  const passwordError = passwordProblem(password);
  if (passwordError) throw new HttpError(400, passwordError);

  const taken = await env.DB.prepare("SELECT email, handle FROM users WHERE email = ? OR handle = ?")
    .bind(email, handle)
    .all();
  for (const row of taken.results || []) {
    if (row.email === email) throw new HttpError(409, "That email already has an account.");
    if (row.handle === handle) throw new HttpError(409, "That handle is taken. Pick another.");
  }

  const salt = toBase64Url(crypto.getRandomValues(new Uint8Array(16)));
  const pepper = passwordPepper(env);
  const hash = await hashPassword(password, salt, pepper);
  const id = crypto.randomUUID();
  try {
    await env.DB.prepare(
      "INSERT INTO users (id, email, handle, name, password, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    )
      .bind(id, email, handle, name, passwordRecord(hash, salt, Boolean(pepper)), Date.now())
      .run();
  } catch {
    throw new HttpError(409, "That account already exists.");
  }

  const token = await createSession(env, id);
  const user = { id, email, handle, name };
  return json(
    { user: publicUser(user), token },
    201,
    { "set-cookie": sessionCookie(token, new URL(request.url).protocol === "https:") },
  );
}

async function signIn(request, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  const ip = clientIp(request);
  if (!allow(`signin:${ip}`, 12, 10 * 60 * 1000)) {
    throw new HttpError(429, "Too many tries. Wait a few minutes and try again.");
  }

  const body = await readJson(request, 8192);
  const email = cleanEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  if (!validEmail(email) || !password) throw new HttpError(400, "Enter your email and password.");

  const row = await env.DB.prepare(
    "SELECT id, email, name, handle, password FROM users WHERE email = ?",
  )
    .bind(email)
    .first();
  if (!row) throw new HttpError(401, "Email or password is not right.");
  const pepper = passwordPepper(env);
  const checker = await checkPassword(password, row.password, pepper);
  if (checker.missingPepper) {
    throw new HttpError(503, "Sign-in is not ready. Try again later.");
  }
  if (!checker.ok) throw new HttpError(401, "Email or password is not right.");
  // A password made before the pepper existed gets the stronger record once,
  // at the next correct sign-in. The password itself never leaves this request.
  if (checker.needsUpgrade) {
    try {
      const newSalt = toBase64Url(crypto.getRandomValues(new Uint8Array(16)));
      const upgraded = await hashPassword(password, newSalt, pepper);
      await env.DB.prepare("UPDATE users SET password = ? WHERE id = ?")
        .bind(passwordRecord(upgraded, newSalt, true), row.id)
        .run();
    } catch (error) {
      console.error("Pour password upgrade failed", error);
    }
  }

  const token = await createSession(env, row.id);
  const user = { id: row.id, email: row.email, name: row.name, handle: row.handle };
  return json(
    { user: publicUser(user), token },
    200,
    { "set-cookie": sessionCookie(token, new URL(request.url).protocol === "https:") },
  );
}

async function signOut(request, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  const auth = request.headers.get("authorization") || "";
  const bearer = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
  const token = bearer || parseCookies(request.headers.get("cookie"))[COOKIE] || "";
  if (token) {
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?")
      .bind(await sha256Hex(token))
      .run();
  }
  return json(
    { user: null },
    200,
    { "set-cookie": clearCookie(new URL(request.url).protocol === "https:") },
  );
}

async function forgotPassword(request, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  if (!allow(`forgot:${clientIp(request)}`, 5, 15 * 60 * 1000)) {
    throw new HttpError(429, "Too many tries. Wait a few minutes and try again.");
  }
  const body = await readJson(request, 8192);
  const email = cleanEmail(body.email);
  if (!validEmail(email)) throw new HttpError(400, "Enter a valid email address.");
  if (!passwordPepper(env) || !resetMailConfig(env)) {
    throw new HttpError(503, "Password reset is not ready. Try again later.");
  }

  const user = await env.DB.prepare("SELECT id, email FROM users WHERE email = ?")
    .bind(email)
    .first();
  // The same answer goes out for a known and an unknown email.
  if (!user) return json({ ok: true, message: RESET_SENT_MESSAGE });
  if (!allow(`forgot-email:${email}`, 2, 10 * 60 * 1000)) {
    return json({ ok: true, message: RESET_SENT_MESSAGE });
  }

  const now = Date.now();
  const recent = await env.DB.prepare(
    "SELECT created_at FROM password_resets WHERE user_id = ? ORDER BY created_at DESC LIMIT 1",
  )
    .bind(user.id)
    .first();
  if (recent && now - Number(recent.created_at) < RESET_REQUEST_GAP_MS) {
    return json({ ok: true, message: RESET_SENT_MESSAGE });
  }
  // The gap stops rapid repeats; this count is a second, durable limit.
  const recentCount = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM password_resets WHERE user_id = ? AND created_at > ?",
  )
    .bind(user.id, now - 15 * 60 * 1000)
    .first();
  if (Number(recentCount?.n) >= 3) {
    return json({ ok: true, message: RESET_SENT_MESSAGE });
  }
  await env.DB.prepare("DELETE FROM password_resets WHERE expires_at < ?")
    .bind(now - 24 * 60 * 60 * 1000)
    .run();

  const code = sixDigitCode();
  const codeHash = await resetCodeHash(env, email, code);
  const id = crypto.randomUUID();
  // A new code replaces the old one, so only the newest email works.
  await env.DB.prepare("UPDATE password_resets SET used = 1 WHERE user_id = ?").bind(user.id).run();
  await env.DB.prepare(
    "INSERT INTO password_resets (id, user_id, code_hash, expires_at, attempts, used, created_at) VALUES (?, ?, ?, ?, 0, 0, ?)",
  )
    .bind(id, user.id, codeHash, now + RESET_CODE_MS, now)
    .run();

  const sent = await sendResetEmail(env, email, code);
  if (!sent.ok) {
    // Keep the generic answer even when mail fails. This does not reveal accounts.
    await env.DB.prepare("DELETE FROM password_resets WHERE id = ?").bind(id).run();
  }
  return json({ ok: true, message: RESET_SENT_MESSAGE });
}

async function resetPassword(request, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  if (!allow(`reset:${clientIp(request)}`, 15, 15 * 60 * 1000)) {
    throw new HttpError(429, "Too many tries. Wait a few minutes and try again.");
  }
  const body = await readJson(request, 8192);
  const email = cleanEmail(body.email);
  const code = typeof body.code === "string" ? body.code.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!validEmail(email)) throw new HttpError(400, "Enter a valid email address.");
  if (!/^\d{6}$/.test(code)) throw new HttpError(400, "Enter the 6-digit code.");
  const passwordError = passwordProblem(password);
  if (passwordError) throw new HttpError(400, passwordError);
  if (!passwordPepper(env)) {
    throw new HttpError(503, "Password reset is not ready. Try again later.");
  }

  const user = await env.DB.prepare("SELECT id, email FROM users WHERE email = ?")
    .bind(email)
    .first();
  if (!user) throw new HttpError(400, "That code is not right or has expired.");
  const row = await env.DB.prepare(
    "SELECT id, code_hash, expires_at, attempts, used FROM password_resets WHERE user_id = ? ORDER BY created_at DESC LIMIT 1",
  )
    .bind(user.id)
    .first();
  if (
    !row ||
    Number(row.used) === 1 ||
    Number(row.expires_at) < Date.now() ||
    Number(row.attempts) >= RESET_CODE_TRIES
  ) {
    throw new HttpError(400, "That code is not right or has expired.");
  }

  const expected = await resetCodeHash(env, email, code);
  if (!expected || !sameText(expected, String(row.code_hash))) {
    const attempts = Number(row.attempts) + 1;
    await env.DB.prepare("UPDATE password_resets SET attempts = ?, used = ? WHERE id = ?")
      .bind(attempts, attempts >= RESET_CODE_TRIES ? 1 : 0, row.id)
      .run();
    throw new HttpError(400, "That code is not right or has expired.");
  }

  const salt = toBase64Url(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await hashPassword(password, salt, passwordPepper(env));
  await env.DB.prepare("UPDATE users SET password = ? WHERE id = ?")
    .bind(passwordRecord(hash, salt, true), user.id)
    .run();
  // A reset signs the person out everywhere and burns every old code.
  await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(user.id).run();
  await env.DB.prepare("DELETE FROM password_resets WHERE user_id = ?").bind(user.id).run();
  return json({ ok: true, message: "Your password is changed. Sign in with your new password." });
}

async function getState(user, env) {
  const row = await env.DB.prepare("SELECT data, updated_at FROM user_state WHERE user_id = ?")
    .bind(user.id)
    .first();
  if (!row) return json({ data: null, updatedAt: 0 });
  let data = null;
  try {
    data = JSON.parse(row.data);
  } catch {
    data = null;
  }
  return json({ data, updatedAt: Number(row.updated_at) || 0 });
}

async function putState(request, user, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  const body = await readJson(request, MAX_STATE + 4096);
  const data = body.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new HttpError(400, "Send the app state as an object.");
  }
  const serialized = JSON.stringify(data);
  if (serialized.length > MAX_STATE) throw new HttpError(413, "That state is too large.");
  await env.DB.prepare(
    "INSERT INTO user_state (user_id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at",
  )
    .bind(user.id, serialized, Date.now())
    .run();
  return json({ ok: true });
}

async function getCommunity(env) {
  const rows = await env.DB.prepare(
    "SELECT c.id, c.name, c.recipe, c.created_at, u.handle FROM community c JOIN users u ON u.id = c.user_id ORDER BY c.created_at DESC LIMIT 200",
  ).all();
  const heartRows = await env.DB.prepare(
    "SELECT drink_id, COUNT(*) AS total FROM hearts GROUP BY drink_id",
  ).all();
  const downloadRows = await env.DB.prepare(
    "SELECT drink_id, COUNT(*) AS total FROM downloads GROUP BY drink_id",
  ).all();
  const hearts = new Map((heartRows.results || []).map((row) => [row.drink_id, Number(row.total)]));
  const downloads = new Map(
    (downloadRows.results || []).map((row) => [row.drink_id, Number(row.total)]),
  );

  const drinks = (rows.results || []).map((row) => {
    let recipe = null;
    try {
      recipe = JSON.parse(row.recipe);
    } catch {
      recipe = null;
    }
    return {
      id: row.id,
      name: row.name,
      by: `@${row.handle}`,
      recipe,
      likes: hearts.get(row.id) || 0,
      downloads: downloads.get(row.id) || 0,
      addedAt: Number(row.created_at) || 0,
    };
  });

  return json({ drinks });
}

async function shareCommunity(request, user, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  if (!allow(`share:${user.id}`, 20, 60 * 60 * 1000)) {
    throw new HttpError(429, "You shared a lot of drinks. Wait an hour and try again.");
  }
  const body = await readJson(request, MAX_COMMUNITY_RECIPE + 4096);
  const drink = body.drink;
  if (!drink || typeof drink !== "object" || Array.isArray(drink)) {
    throw new HttpError(400, "Send a drink to share.");
  }
  const name = typeof drink.name === "string" ? drink.name.trim().slice(0, 60) : "";
  if (!name) throw new HttpError(400, "The drink needs a name.");
  if (!Array.isArray(drink.ingredients) || drink.ingredients.length === 0) {
    throw new HttpError(400, "The drink needs ingredients.");
  }
  const totalOz = Number(drink.totalOz);
  if (!Number.isFinite(totalOz) || totalOz <= 0 || totalOz > 1000) {
    throw new HttpError(400, "The drink size is not valid.");
  }
  if (drink.method !== "shake" && drink.method !== "stir") {
    throw new HttpError(400, "The drink needs a method.");
  }
  if (typeof drink.glass !== "string" || !drink.glass.trim()) {
    throw new HttpError(400, "The drink needs a glass.");
  }

  const stored = {
    id: "",
    name,
    description: typeof drink.description === "string" ? drink.description.slice(0, 500) : "",
    ingredients: drink.ingredients.slice(0, 24),
    totalOz,
    glass: drink.glass.trim().slice(0, 40),
    method: drink.method,
    steps: Array.isArray(drink.steps) ? drink.steps.slice(0, 8).map((step) => String(step).slice(0, 240)) : undefined,
    character:
      drink.character && typeof drink.character === "object"
        ? {
            healthy: Boolean(drink.character.healthy),
            sweet: Boolean(drink.character.sweet),
            boozy: Boolean(drink.character.boozy),
          }
        : undefined,
  };
  const serialized = JSON.stringify(stored);
  if (serialized.length > MAX_COMMUNITY_RECIPE) throw new HttpError(413, "That drink is too large.");

  const id = `cloud-${crypto.randomUUID()}`;
  stored.id = id;
  const createdAt = Date.now();
  await env.DB.prepare(
    "INSERT INTO community (id, user_id, name, recipe, created_at) VALUES (?, ?, ?, ?, ?)",
  )
    .bind(id, user.id, name, JSON.stringify(stored), createdAt)
    .run();

  return json(
    {
      drink: {
        id,
        name,
        by: `@${user.handle}`,
        recipe: stored,
        likes: 0,
        downloads: 0,
        addedAt: createdAt,
      },
    },
    201,
  );
}

async function deleteCommunity(request, user, env, id) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  const row = await env.DB.prepare("SELECT user_id FROM community WHERE id = ?").bind(id).first();
  if (!row) throw new HttpError(404, "That drink is not on the board.");
  if (row.user_id !== user.id) throw new HttpError(403, "That drink belongs to someone else.");
  await env.DB.prepare("DELETE FROM community WHERE id = ?").bind(id).run();
  return json({ ok: true });
}

async function heartDrink(request, user, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  const body = await readJson(request, 2048);
  const drinkId = typeof body.drinkId === "string" ? body.drinkId.slice(0, 80) : "";
  if (!drinkId.startsWith("cloud-")) throw new HttpError(400, "That drink cannot be hearted.");
  if (body.liked) {
    await env.DB.prepare(
      "INSERT INTO hearts (user_id, drink_id, created_at) VALUES (?, ?, ?) ON CONFLICT(user_id, drink_id) DO NOTHING",
    )
      .bind(user.id, drinkId, Date.now())
      .run();
  } else {
    await env.DB.prepare("DELETE FROM hearts WHERE user_id = ? AND drink_id = ?")
      .bind(user.id, drinkId)
      .run();
  }
  const row = await env.DB.prepare("SELECT COUNT(*) AS total FROM hearts WHERE drink_id = ?")
    .bind(drinkId)
    .first();
  return json({ likes: Number(row?.total) || 0 });
}

async function keepDrink(request, user, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  const body = await readJson(request, 2048);
  const drinkId = typeof body.drinkId === "string" ? body.drinkId.slice(0, 80) : "";
  if (!drinkId.startsWith("cloud-")) throw new HttpError(400, "That drink cannot be kept.");
  await env.DB.prepare(
    "INSERT INTO downloads (user_id, drink_id, created_at) VALUES (?, ?, ?) ON CONFLICT(user_id, drink_id) DO NOTHING",
  )
    .bind(user.id, drinkId, Date.now())
    .run();
  const row = await env.DB.prepare("SELECT COUNT(*) AS total FROM downloads WHERE drink_id = ?")
    .bind(drinkId)
    .first();
  return json({ downloads: Number(row?.total) || 0 });
}

// Pour points. Keep these numbers in step with src/lib/points.ts.
// Every community recipe costs the same, and the whole price goes to its maker.
const RECIPE_PRICE = 100;
const POINT_EARN = {
  casual: 10,
  "casual-perfect": 15,
  "robot-win": 25,
  "robot-loss": 5,
};
const ONLINE_WIN_POINTS = 50;
const ONLINE_LOSS_POINTS = 15;

/** One person's wallet: balance, bought recipes, and where the points came from. */
async function walletFor(env, userId) {
  const wallet = await env.DB.prepare("SELECT points FROM wallets WHERE user_id = ?")
    .bind(userId)
    .first();
  const boughtRows = await env.DB.prepare(
    "SELECT drink_id FROM purchases WHERE user_id = ? ORDER BY created_at DESC",
  )
    .bind(userId)
    .all();
  const eventRows = await env.DB.prepare(
    "SELECT reason, SUM(amount) AS total FROM point_events WHERE user_id = ? GROUP BY reason",
  )
    .bind(userId)
    .all();
  let fromGames = 0;
  let fromSales = 0;
  for (const row of eventRows.results || []) {
    const total = Number(row.total) || 0;
    if (row.reason === "sale") fromSales += total;
    else if (String(row.reason).startsWith("game:")) fromGames += total;
  }
  return {
    points: Math.max(0, Number(wallet?.points) || 0),
    bought: (boughtRows.results || []).map((row) => row.drink_id),
    fromGames,
    fromSales,
  };
}

/** Adds points once for each event key, so a retry or a race rematch never pays twice. */
async function awardPoints(env, userId, amount, reason, eventKey) {
  if (!userId || !Number.isFinite(amount) || amount <= 0) return false;
  const now = Date.now();
  const inserted = await env.DB.prepare(
    "INSERT OR IGNORE INTO point_events (id, user_id, amount, reason, created_at) VALUES (?, ?, ?, ?, ?)",
  )
    .bind(eventKey, userId, amount, reason, now)
    .run();
  if (Number(inserted.meta?.changes) === 0) return false;
  await env.DB.prepare(
    "INSERT INTO wallets (user_id, points, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET points = wallets.points + excluded.points, updated_at = excluded.updated_at",
  )
    .bind(userId, amount, now)
    .run();
  return true;
}

// One finished casual drink or robot race. The kind picks the amount; the phone
// sends a reward id so a retry banks the points only once.
async function earnWallet(request, user, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  const body = await readJson(request, 2048);
  const kind = typeof body.kind === "string" ? body.kind : "";
  // A one-minute round banks its final score. The phone sends the score, so
  // keep it a whole number with a sane cap for a 60-second rush.
  const scoreRound = kind === "score";
  const amount = scoreRound
    ? Math.min(500, Math.max(0, Math.floor(Number(body.amount) || 0)))
    : Object.prototype.hasOwnProperty.call(POINT_EARN, kind)
      ? POINT_EARN[kind]
      : 0;
  if (!Number.isFinite(amount) || (amount <= 0 && !scoreRound)) {
    throw new HttpError(400, "That game reward is not known.");
  }
  const eventId = typeof body.eventId === "string" ? body.eventId.trim().slice(0, 80) : "";
  if (eventId.length < 4) throw new HttpError(400, "The game reward needs an id.");
  if (!allow(`points-earn:${user.id}`, 180, 60 * 60 * 1000)) {
    throw new HttpError(429, "Take a short break, then play again.");
  }
  if (amount <= 0) {
    return json({ awarded: 0, wallet: await walletFor(env, user.id) });
  }
  const awarded = await awardPoints(env, user.id, amount, `game:${kind}`, `claim:${user.id}:${eventId}`);
  return json({
    awarded: awarded ? amount : 0,
    wallet: await walletFor(env, user.id),
  });
}

// Buys one community recipe with points. The buyer pays the price and the maker
// gets every point of it, in one D1 batch. Buying also keeps the drink once.
async function buyMarketRecipe(request, user, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  const body = await readJson(request, 2048);
  const drinkId = typeof body.drinkId === "string" ? body.drinkId.trim().slice(0, 80) : "";
  if (!drinkId.startsWith("cloud-")) throw new HttpError(400, "That recipe is not in the market.");
  const row = await env.DB.prepare(
    "SELECT c.id, c.name, c.user_id, u.handle FROM community c JOIN users u ON u.id = c.user_id WHERE c.id = ?",
  )
    .bind(drinkId)
    .first();
  if (!row) throw new HttpError(404, "That recipe is not in the market.");
  if (row.user_id === user.id) {
    throw new HttpError(400, "That is your own recipe. Others can buy it from you.");
  }
  const already = await env.DB.prepare("SELECT 1 AS ok FROM purchases WHERE user_id = ? AND drink_id = ?")
    .bind(user.id, drinkId)
    .first();
  if (already) throw new HttpError(409, "You already own this recipe.");
  const wallet = await env.DB.prepare("SELECT points FROM wallets WHERE user_id = ?").bind(user.id).first();
  const balance = Math.max(0, Number(wallet?.points) || 0);
  if (balance < RECIPE_PRICE) {
    throw new HttpError(400, `You need ${RECIPE_PRICE - balance} more points for this recipe.`);
  }
  const now = Date.now();
  try {
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO purchases (user_id, drink_id, price, creator_id, created_at) VALUES (?, ?, ?, ?, ?)",
      ).bind(user.id, drinkId, RECIPE_PRICE, row.user_id, now),
      env.DB.prepare(
        "INSERT INTO downloads (user_id, drink_id, created_at) VALUES (?, ?, ?) ON CONFLICT(user_id, drink_id) DO NOTHING",
      ).bind(user.id, drinkId, now),
      env.DB.prepare(
        "INSERT INTO point_events (id, user_id, amount, reason, created_at) VALUES (?, ?, ?, 'purchase', ?)",
      ).bind(`buy:${user.id}:${drinkId}`, user.id, -RECIPE_PRICE, now),
      env.DB.prepare(
        "UPDATE wallets SET points = points - ?, updated_at = ? WHERE user_id = ? AND points >= ?",
      ).bind(RECIPE_PRICE, now, user.id, RECIPE_PRICE),
      env.DB.prepare(
        "INSERT OR IGNORE INTO point_events (id, user_id, amount, reason, created_at) VALUES (?, ?, ?, 'sale', ?)",
      ).bind(`sale:${user.id}:${drinkId}`, row.user_id, RECIPE_PRICE, now),
      env.DB.prepare(
        "INSERT INTO wallets (user_id, points, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET points = wallets.points + excluded.points, updated_at = excluded.updated_at",
      ).bind(row.user_id, RECIPE_PRICE, now),
    ]);
  } catch {
    throw new HttpError(409, "That recipe was already bought with this account.");
  }
  return json({
    wallet: await walletFor(env, user.id),
    creator: `@${row.handle}`,
    price: RECIPE_PRICE,
  });
}

async function assistant(request, user, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  if (!allow(`ai:${user.id}`, 12, 60 * 1000)) {
    throw new HttpError(429, "Too many AI requests. Wait a minute and try again.");
  }
  const body = await readJson(request, 12000);
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) throw new HttpError(400, "Tell me what drink you want to make first.");
  if (message.length > 600) throw new HttpError(400, "Keep your drink description under 600 characters.");

  // A Worker cannot call another site in its own zone: that request returns 522.
  // The app falls back to the public drink service until this server holds a key.
  const upstreamUrl = (env.AI_UPSTREAM || "").trim();
  if (!upstreamUrl) {
    return json(
      {
        error: "not_configured",
        message: "The AI drink maker is not set up on this server yet.",
      },
      503,
    );
  }
  let upstream;
  try {
    upstream = await fetch(upstreamUrl, {
      method: "POST",
      headers: { "content-type": "application/json", "x-pour-plus": "1" },
      body: JSON.stringify({ ...body, message }),
      signal: AbortSignal.timeout(32000),
    });
  } catch {
    throw new HttpError(504, "The AI drink maker took too long. Try again.");
  }

  const raw = await upstream.text();
  return new Response(raw, {
    status: upstream.status,
    headers: { ...JSON_HEADERS, "content-type": "application/json; charset=utf-8" },
  });
}

// Pour Together: a two-player drink race. The server owns the room, the target
// drink and the times, so neither phone can pick a different game.
// Pour Together uses the Speed Pour bar: four pourer bottles, four mixers and
// four garnishes. Every race shows all twelve items, in bar order.
const TOGETHER_BAR = [
  { name: "Vodka", color: "#D8ECF2" },
  { name: "Gin", color: "#BFE4D2" },
  { name: "Whiskey", color: "#D49233" },
  { name: "Rum", color: "#BC6A2D" },
  { name: "Cola", color: "#45271B" },
  { name: "Tonic", color: "#CFEDE7" },
  { name: "Orange", color: "#F2A030" },
  { name: "Lime", color: "#B3CD4E" },
  { name: "Lime wedge", color: "#6FAF3E" },
  { name: "Mint", color: "#37975F" },
  { name: "Cherry", color: "#C22C43" },
  { name: "Orange peel", color: "#EC8125" },
];
const TOGETHER_ITEM = Object.fromEntries(TOGETHER_BAR.map((item) => [item.name, item]));
const togetherIngredient = (name) => ({ name, color: TOGETHER_ITEM[name].color });

// The server's order book matches the Speed Pour DRINKS list. A repeated
// ingredient name means the ticket needs another tap of that item.
const togetherDrink = (name, glass, parts) => ({
  name,
  glass,
  ingredients: parts.flatMap(([item, count]) =>
    Array.from({ length: count }, () => togetherIngredient(item)),
  ),
});

const TOGETHER_TARGETS = [
  togetherDrink("Lime Drop", "Shot glass", [["Vodka", 1], ["Lime", 1]]),
  togetherDrink("Rum Kick", "Shot glass", [["Rum", 1], ["Orange", 1]]),
  togetherDrink("Gin Snap", "Shot glass", [["Gin", 1], ["Lime", 1]]),
  togetherDrink("Vodka Tonic", "Rocks glass", [["Vodka", 1], ["Tonic", 1], ["Lime wedge", 1]]),
  togetherDrink("Whiskey Cherry", "Rocks glass", [["Whiskey", 2], ["Cherry", 1]]),
  togetherDrink("Gin Gimlet", "Rocks glass", [["Gin", 2], ["Lime", 1]]),
  togetherDrink("Rum Gold", "Rocks glass", [["Rum", 2], ["Orange peel", 1]]),
  togetherDrink("Gin & Tonic", "Highball glass", [["Gin", 2], ["Tonic", 1], ["Lime wedge", 1]]),
  togetherDrink("Whiskey Cola", "Highball glass", [["Whiskey", 1], ["Cola", 2], ["Cherry", 1]]),
  togetherDrink("Vodka Lime Fizz", "Highball glass", [["Vodka", 1], ["Lime", 1], ["Tonic", 2]]),
  togetherDrink("Rum Cooler", "Highball glass", [["Rum", 1], ["Orange", 2], ["Mint", 1]]),
  togetherDrink("Garden Highball", "Highball glass", [["Gin", 1], ["Tonic", 1], ["Lime", 1], ["Mint", 1]]),
  togetherDrink("Long Gin", "Tall glass", [["Gin", 1], ["Tonic", 2], ["Lime", 1], ["Lime wedge", 1]]),
  togetherDrink("Rum Runner", "Tall glass", [["Rum", 2], ["Orange", 2], ["Cherry", 1]]),
  togetherDrink("Whiskey Smash", "Tall glass", [["Whiskey", 1], ["Cola", 2], ["Orange peel", 1], ["Cherry", 1]]),
  togetherDrink("High Tide", "Tall glass", [["Vodka", 1], ["Lime", 1], ["Tonic", 2], ["Mint", 1]]),
  togetherDrink("House Special", "Tall glass", [["Gin", 1], ["Rum", 1], ["Orange", 1], ["Lime", 1], ["Cola", 1]]),
  togetherDrink("Party Rum Punch", "Jug", [["Rum", 2], ["Orange", 2], ["Cola", 1], ["Lime", 1], ["Mint", 1]]),
  togetherDrink("Jug & Tonic", "Jug", [["Gin", 2], ["Tonic", 3], ["Lime", 1], ["Lime wedge", 1]]),
  togetherDrink("Whiskey Jug", "Jug", [["Whiskey", 2], ["Cola", 3], ["Cherry", 1], ["Orange peel", 1]]),
  togetherDrink("Sunset Jug", "Jug", [["Vodka", 2], ["Orange", 2], ["Lime", 1], ["Tonic", 1], ["Mint", 1]]),
];
// One-minute live score rush. Keep these in step with src/lib/game-rules.ts.
const TOGETHER_PENALTY_MS = 3000;
const TOGETHER_RACE_MS = 60000;
const TOGETHER_SCORE_PENALTY = 5;
const TOGETHER_DRINK_POINTS = 10;
const TOGETHER_PERFECT_BONUS = 5;
const TOGETHER_RUN_TARGETS = 42;
const TOGETHER_SCORE_CAP = 500;

const TOGETHER_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";

function togetherNewCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return Array.from(bytes, (byte) => TOGETHER_LETTERS[byte % TOGETHER_LETTERS.length]).join("");
}

function togetherCheckCode(value) {
  const code = typeof value === "string" ? value.trim().toUpperCase() : "";
  if (!/^[A-HJ-NP-Z]{4}$/.test(code)) throw new HttpError(400, "Enter the 4-letter room code.");
  return code;
}

function togetherCode(body) {
  return togetherCheckCode(body.code);
}

function togetherTargets(row) {
  if (!row.target) return [];
  try {
    const parsed = JSON.parse(row.target);
    if (Array.isArray(parsed)) return parsed.filter((item) => item && Array.isArray(item.ingredients));
    if (parsed && Array.isArray(parsed.ingredients)) return [parsed];
  } catch {
    // A broken target is no drink.
  }
  return [];
}

function togetherCurrentTarget(row) {
  const targets = togetherTargets(row);
  if (!targets.length) return null;
  const index = Math.max(0, Number(row.round_index) || 0);
  return targets[index % targets.length];
}

function togetherRoundOver(row, now = Date.now()) {
  if (row.start_at === null || row.start_at === undefined) return false;
  if (Number(row.host_left) === 1 || Number(row.guest_left) === 1) return true;
  return now >= Number(row.start_at) + TOGETHER_RACE_MS;
}

function togetherWinner(row, now = Date.now()) {
  const hostLeft = Number(row.host_left) === 1;
  const guestLeft = Number(row.guest_left) === 1;
  if (hostLeft && !guestLeft) return "guest";
  if (guestLeft && !hostLeft) return "host";
  if (row.start_at === null || row.start_at === undefined) return null;
  if (now < Number(row.start_at) + TOGETHER_RACE_MS) return null;
  const hostScore = Math.max(0, Number(row.host_score) || 0);
  const guestScore = Math.max(0, Number(row.guest_score) || 0);
  if (hostScore === guestScore) return null;
  return hostScore > guestScore ? "host" : "guest";
}

function togetherTiles() {
  return TOGETHER_BAR.map((item) => ({ ...item }));
}

function togetherEmptyProgress() {
  return {
    host: { picks: [], wrongs: 0, orderMistakes: 0 },
    guest: { picks: [], wrongs: 0, orderMistakes: 0 },
  };
}

function togetherRoom(row, viewerId, progress) {
  const target = togetherCurrentTarget(row);
  const won = progress || togetherEmptyProgress();
  const now = Date.now();
  return {
    code: row.code,
    host: { id: row.host_id, name: row.host_name },
    guest: row.guest_id ? { id: row.guest_id, name: row.guest_name } : null,
    startAt: row.start_at === null || row.start_at === undefined ? null : Number(row.start_at),
    target,
    tiles: target ? togetherTiles() : [],
    picks: { host: [...won.host.picks], guest: [...won.guest.picks] },
    wrongs: { host: won.host.wrongs, guest: won.guest.wrongs },
    scores: {
      host: Math.max(0, Number(row.host_score) || 0),
      guest: Math.max(0, Number(row.guest_score) || 0),
    },
    drinks: {
      host: Math.max(0, Number(row.host_drinks) || 0),
      guest: Math.max(0, Number(row.guest_drinks) || 0),
    },
    penalties: {
      host: won.host.wrongs * TOGETHER_PENALTY_MS,
      guest: won.guest.wrongs * TOGETHER_PENALTY_MS,
    },
    penaltyMs: TOGETHER_PENALTY_MS,
    roundMs: TOGETHER_RACE_MS,
    roundIndex: Math.max(0, Number(row.round_index) || 0),
    now,
    left: {
      host: Number(row.host_left) === 1,
      guest: Number(row.guest_left) === 1,
    },
    winner: togetherWinner(row, now),
    you: row.host_id === viewerId ? "host" : "guest",
  };
}

async function togetherRow(env, code) {
  return env.DB.prepare("SELECT * FROM together_rooms WHERE code = ?").bind(code).first();
}

async function togetherProgress(env, code) {
  const rows = await env.DB.prepare(
    "SELECT side, picks, wrongs, order_mistakes FROM together_race WHERE code = ?",
  )
    .bind(code)
    .all();
  const progress = togetherEmptyProgress();
  for (const found of rows.results || []) {
    if (found.side !== "host" && found.side !== "guest") continue;
    try {
      const picks = JSON.parse(found.picks);
      if (Array.isArray(picks)) {
        progress[found.side].picks = picks.filter((pick) => typeof pick === "string").slice(0, 12);
      }
    } catch {
      // A broken row is an empty glass.
    }
    progress[found.side].wrongs = Math.max(0, Number(found.wrongs) || 0);
    progress[found.side].orderMistakes = Math.max(0, Number(found.order_mistakes) || 0);
  }
  return progress;
}

// Bank each player's final score once when a round ends. A player who left
// early gets no points for that round.
async function togetherAwardScores(env, row) {
  if (row.start_at === null || row.start_at === undefined || !row.guest_id) return;
  if (!togetherRoundOver(row)) return;
  const start = Number(row.start_at);
  const sides = ["host", "guest"];
  for (const side of sides) {
    const left = Number(side === "host" ? row.host_left : row.guest_left) === 1;
    const userId = side === "host" ? row.host_id : row.guest_id;
    const score = Math.min(
      TOGETHER_SCORE_CAP,
      Math.max(0, Math.floor(Number(side === "host" ? row.host_score : row.guest_score) || 0)),
    );
    if (!left && userId && score > 0) {
      await awardPoints(
        env,
        userId,
        score,
        "game:online-score",
        `together:${row.code}:${start}:score:${side}`,
      );
    }
  }
}

// A wrong tap, overpour or underpour dumps the glass, costs points and adds time.
async function togetherMistake(env, code, side, userId, progress, kind, roundIndex) {
  const mine = progress[side];
  mine.wrongs += 1;
  mine.orderMistakes += 1;
  mine.picks = [];
  const saved = await saveTogetherProgress(
    env,
    code,
    side,
    mine.picks,
    mine.wrongs,
    mine.orderMistakes,
    roundIndex,
  );
  // The other player served first, so this glass belongs to the old drink.
  if (Number(saved.meta?.changes) === 0) {
    const fresh = await togetherRow(env, code);
    return {
      room: togetherRoom(fresh, userId, await togetherProgress(env, code)),
      penaltyMs: 0,
      mistakeKind: null,
    };
  }
  const scoreCol = side === "host" ? "host_score" : "guest_score";
  const mistakeCol = side === "host" ? "host_mistakes" : "guest_mistakes";
  await env.DB.prepare(
    `UPDATE together_rooms SET ${scoreCol} = MAX(0, ${scoreCol} - ?), ${mistakeCol} = ${mistakeCol} + 1 WHERE code = ? AND round_index = ?`,
  )
    .bind(TOGETHER_SCORE_PENALTY, code, roundIndex)
    .run();
  const after = await togetherRow(env, code);
  const room = togetherRoom(after, userId, progress);
  await togetherPublish(env, room);
  return { room, penaltyMs: TOGETHER_PENALTY_MS, mistakeKind: kind };
}

function togetherMember(row, user) {
  if (row.host_id !== user.id && row.guest_id !== user.id) {
    throw new HttpError(403, "Join the game first.");
  }
}

function realtimeHub(env) {
  if (!env.REALTIME) throw new Error("Realtime is not configured.");
  return env.REALTIME.get(env.REALTIME.idFromName("hub"));
}

async function realtimeCall(env, path, body) {
  const response = await realtimeHub(env).fetch(
    new Request("https://realtime" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
  if (!response.ok) throw new Error("Realtime request failed (" + response.status + ").");
  return response;
}

async function createRealtimeTicket(env, { room, userId, origin }) {
  return (
    await realtimeCall(env, "/ticket", {
      room,
      userId,
      origin,
      publish: false,
      presence: true,
    })
  ).json();
}

async function publishRealtime(env, { room, event, data }) {
  await realtimeCall(env, "/publish", { room, event, data });
}

// A broadcast has no single viewer, so `you` is left for the client to work out.
async function togetherPublish(env, room) {
  try {
    if (!env.REALTIME) return;
    await publishRealtime(env, {
      room: `together:${room.code}`,
      event: "state",
      data: { room: { ...room, you: null } },
    });
  } catch {
    // The phones still catch up on the next poll.
  }
}

async function createTogether(request, user, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  if (!allow(`together-create:${user.id}`, 6, 60000)) {
    throw new HttpError(429, "Take a short break, then make a room.");
  }
  const name = cleanName(user.name) || cleanHandle(user.handle);
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const code = togetherNewCode();
    try {
      await env.DB.prepare(
        "INSERT INTO together_rooms (code, host_id, host_name, created_at) VALUES (?, ?, ?, ?)",
      )
        .bind(code, user.id, name, Date.now())
        .run();
      return json({ code });
    } catch {
      // The code is taken, so try another one.
    }
  }
  throw new HttpError(503, "Could not make a room. Try again.");
}

async function joinTogether(request, user, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  const body = await readJson(request, 2048);
  const code = togetherCode(body);
  const row = await togetherRow(env, code);
  if (!row) throw new HttpError(404, "That room does not exist.");
  if (row.host_id === user.id || row.guest_id === user.id) return json({ ok: true });
  if (row.guest_id) throw new HttpError(409, "That room is full.");
  await env.DB.prepare(
    "UPDATE together_rooms SET guest_id = ?, guest_name = ? WHERE code = ? AND guest_id IS NULL",
  )
    .bind(user.id, cleanName(user.name) || cleanHandle(user.handle), code)
    .run();
  const after = await togetherRow(env, code);
  if (!after || after.guest_id !== user.id) throw new HttpError(409, "That room is full.");
  await togetherPublish(env, togetherRoom(after, null, await togetherProgress(env, code)));
  return json({ ok: true });
}

async function getTogether(user, env, url) {
  const code = togetherCheckCode(url.searchParams.get("code"));
  const row = await togetherRow(env, code);
  if (!row) throw new HttpError(404, "That room does not exist.");
  togetherMember(row, user);
  await togetherAwardScores(env, row);
  return json({ room: togetherRoom(row, user.id, await togetherProgress(env, code)) });
}

async function startTogether(request, user, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  const body = await readJson(request, 2048);
  const code = togetherCode(body);
  const row = await togetherRow(env, code);
  if (!row) throw new HttpError(404, "That room does not exist.");
  togetherMember(row, user);
  if (row.host_id !== user.id) throw new HttpError(403, "Only the host can start the race.");
  if (!row.guest_id) throw new HttpError(409, "Wait for the other player.");
  if (!allow(`together-start:${user.id}`, 10, 60000)) {
    throw new HttpError(429, "Take a short break, then start again.");
  }
  await togetherAwardScores(env, row);
  // Shuffle the order book for this round: 42 drinks are more than a minute
  // can use, so neither player runs out of orders.
  const pool = TOGETHER_TARGETS.map((drink) => drink);
  for (let at = pool.length - 1; at > 0; at -= 1) {
    const swap = Math.floor(Math.random() * (at + 1));
    [pool[at], pool[swap]] = [pool[swap], pool[at]];
  }
  const targets = Array.from({ length: TOGETHER_RUN_TARGETS }, (_, index) => pool[index % pool.length]);
  await env.DB.prepare(
    `UPDATE together_rooms SET target = ?, start_at = ?, host_ms = NULL, guest_ms = NULL,
       host_left = 0, guest_left = 0, host_score = 0, guest_score = 0,
       host_drinks = 0, guest_drinks = 0, host_mistakes = 0, guest_mistakes = 0,
       round_index = 0 WHERE code = ?`,
  )
    .bind(JSON.stringify(targets), Date.now() + 1200, code)
    .run();
  await env.DB.prepare("DELETE FROM together_race WHERE code = ?").bind(code).run();
  const after = await togetherRow(env, code);
  const room = togetherRoom(after, user.id);
  await togetherPublish(env, room);
  return json({ room });
}

function togetherSide(row, user) {
  return row.host_id === user.id ? "host" : "guest";
}

function togetherTargetOf(row) {
  try {
    return row.target ? JSON.parse(row.target) : null;
  } catch {
    return null;
  }
}

async function saveTogetherProgress(env, code, side, picks, wrongs, orderMistakes, roundIndex) {
  return env.DB.prepare(
    `INSERT INTO together_race (code, side, picks, wrongs, order_mistakes, round_index)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(code, side) DO UPDATE SET picks = excluded.picks, wrongs = excluded.wrongs,
       order_mistakes = excluded.order_mistakes
     WHERE together_race.round_index = excluded.round_index`,
  )
    .bind(code, side, JSON.stringify(picks), wrongs, orderMistakes, roundIndex)
    .run();
}

function togetherActive(row, user) {
  togetherMember(row, user);
  if (Number(row.host_left) === 1 || Number(row.guest_left) === 1) {
    throw new HttpError(409, "The other player left the race.");
  }
  if (row.start_at === null || row.start_at === undefined) {
    throw new HttpError(409, "The race has not started.");
  }
  const startedAt = Number(row.start_at);
  const now = Date.now();
  if (now < startedAt) throw new HttpError(409, "The race has not started.");
  if (now >= startedAt + TOGETHER_RACE_MS) throw new HttpError(409, "That race is over.");
  return startedAt;
}

function togetherSideHasTime(startedAt, wrongs) {
  return Date.now() < startedAt + TOGETHER_RACE_MS - wrongs * TOGETHER_PENALTY_MS;
}

// The phone sends only the name it tapped. The server decides if it is right,
// or if it is a wrong ingredient or overpour, and applies the penalty itself.
async function pickTogether(request, user, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  const body = await readJson(request, 2048);
  const code = togetherCode(body);
  const ingredient = typeof body.ingredient === "string" ? body.ingredient.trim() : "";
  if (!ingredient) throw new HttpError(400, "Pick an ingredient.");
  const row = await togetherRow(env, code);
  if (!row) throw new HttpError(404, "That room does not exist.");
  const startedAt = togetherActive(row, user);
  if (!allow(`together-pick:${user.id}`, 240, 60000)) {
    throw new HttpError(429, "Take a short break, then tap again.");
  }
  const side = togetherSide(row, user);
  const progress = await togetherProgress(env, code);
  const mine = progress[side];
  if (!togetherSideHasTime(startedAt, mine.wrongs)) {
    throw new HttpError(409, "Your time is up.");
  }
  const target = togetherCurrentTarget(row);
  if (!target) throw new HttpError(409, "The race has no drink.");
  const tiles = togetherTiles();
  if (!tiles.some((tile) => tile.name === ingredient)) {
    throw new HttpError(400, "That ingredient is not on the table.");
  }
  const roundIndex = Math.max(0, Number(row.round_index) || 0);
  // The other player served first: ignore a tap meant for the old drink.
  const expectedRound = Number.isInteger(body.roundIndex) ? Number(body.roundIndex) : null;
  if (expectedRound !== null && expectedRound !== roundIndex) {
    return json({
      room: togetherRoom(row, user.id, progress),
      correct: false,
      penaltyMs: 0,
      mistakeKind: null,
    });
  }
  // The build order is the recipe order: only the next missing pour counts.
  const next = target.ingredients[mine.picks.length];
  if (next && next.name === ingredient) {
    mine.picks.push(ingredient);
    const saved = await saveTogetherProgress(
      env,
      code,
      side,
      mine.picks,
      mine.wrongs,
      mine.orderMistakes,
      roundIndex,
    );
    if (Number(saved.meta?.changes) === 0) {
      const fresh = await togetherRow(env, code);
      return json({
        room: togetherRoom(fresh, user.id, await togetherProgress(env, code)),
        correct: false,
        penaltyMs: 0,
        mistakeKind: null,
      });
    }
    const room = togetherRoom(await togetherRow(env, code), user.id, progress);
    await togetherPublish(env, room);
    return json({ room, correct: true, penaltyMs: 0, mistakeKind: null });
  }
  const required = target.ingredients.filter((item) => item.name === ingredient).length;
  const poured = mine.picks.filter((pick) => pick === ingredient).length;
  const kind = required > 0 && poured >= required ? "overpour" : "wrong";
  const mistake = await togetherMistake(env, code, side, user.id, progress, kind, roundIndex);
  return json({ ...mistake, correct: false });
}

// A full glass scores points and moves both players to the next drink. A glass
// that is not full is an underpour and costs the player time and points.
async function serveTogether(request, user, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  const body = await readJson(request, 2048);
  const code = togetherCode(body);
  const row = await togetherRow(env, code);
  if (!row) throw new HttpError(404, "That room does not exist.");
  const startedAt = togetherActive(row, user);
  if (!allow(`together-serve:${user.id}`, 60, 60000)) {
    throw new HttpError(429, "Take a short break, then race again.");
  }
  const side = togetherSide(row, user);
  const progress = await togetherProgress(env, code);
  const mine = progress[side];
  if (!togetherSideHasTime(startedAt, mine.wrongs)) {
    throw new HttpError(409, "Your time is up.");
  }
  const target = togetherCurrentTarget(row);
  if (!target) throw new HttpError(409, "The race has no drink.");
  const currentIndex = Math.max(0, Number(row.round_index) || 0);
  // A request meant for the drink the other player just finished is ignored.
  const expectedRound = Number.isInteger(body.roundIndex) ? Number(body.roundIndex) : null;
  if (expectedRound !== null && expectedRound !== currentIndex) {
    return json({ room: togetherRoom(row, user.id, progress), served: false, penaltyMs: 0, mistakeKind: null });
  }
  // A full glass holds every pour in the recipe order.
  const full =
    mine.picks.length === target.ingredients.length &&
    target.ingredients.every((item, index) => mine.picks[index] === item.name);
  if (!full) {
    // An empty glass is never an underpour: the screen only calls serve early
    // after at least one pour, and a stale auto-serve lands here after a reset.
    if (mine.picks.length === 0) {
      return json({ room: togetherRoom(row, user.id, progress), served: false, penaltyMs: 0, mistakeKind: null });
    }
    const mistake = await togetherMistake(
      env,
      code,
      side,
      user.id,
      progress,
      "underpour",
      currentIndex,
    );
    return json({ ...mistake, served: false });
  }
  const earned = TOGETHER_DRINK_POINTS + (mine.orderMistakes === 0 ? TOGETHER_PERFECT_BONUS : 0);
  const scoreCol = side === "host" ? "host_score" : "guest_score";
  const drinksCol = side === "host" ? "host_drinks" : "guest_drinks";
  // The update only lands if no other serve moved the drink on first.
  const written = await env.DB.prepare(
    `UPDATE together_rooms SET ${scoreCol} = ${scoreCol} + ?, ${drinksCol} = ${drinksCol} + 1,
       round_index = round_index + 1
     WHERE code = ? AND round_index = ? AND start_at = ? AND host_left = 0 AND guest_left = 0`,
  )
    .bind(earned, code, currentIndex, startedAt)
    .run();
  if (Number(written.meta?.changes) > 0) {
    // The next drink starts empty for both players. Total mistakes stay.
    await env.DB.prepare(
      "UPDATE together_race SET picks = '[]', order_mistakes = 0, round_index = round_index + 1 WHERE code = ?",
    )
      .bind(code)
      .run();
  }
  const after = await togetherRow(env, code);
  const room = togetherRoom(after, user.id, await togetherProgress(env, code));
  const served = Number(written.meta?.changes) > 0;
  if (served) await togetherPublish(env, room);
  return json({ room, served, penaltyMs: 0, mistakeKind: null });
}

// Pouring out an unfinished glass is an underpour. Kept for old app versions;
// the current screen calls serve early instead.
async function emptyTogether(request, user, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  const body = await readJson(request, 2048);
  const code = togetherCode(body);
  const row = await togetherRow(env, code);
  if (!row) throw new HttpError(404, "That room does not exist.");
  const startedAt = togetherActive(row, user);
  const side = togetherSide(row, user);
  const progress = await togetherProgress(env, code);
  const mine = progress[side];
  if (!mine.picks.length) {
    return json({ room: togetherRoom(row, user.id, progress) });
  }
  if (!togetherSideHasTime(startedAt, mine.wrongs)) throw new HttpError(409, "Your time is up.");
  const roundIndex = Math.max(0, Number(row.round_index) || 0);
  const mistake = await togetherMistake(env, code, side, user.id, progress, "underpour", roundIndex);
  return json({ ...mistake, room: mistake.room });
}

// Back out of the room. In a live race the other player wins by default.
async function leaveTogether(request, user, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  const body = await readJson(request, 2048);
  const code = togetherCode(body);
  const row = await togetherRow(env, code);
  if (!row || (row.host_id !== user.id && row.guest_id !== user.id)) {
    return json({ ok: true, room: null });
  }
  const side = togetherSide(row, user);
  const started = row.start_at !== null && row.start_at !== undefined;
  if (!started) {
    // No race yet: free the seat. A room with no host is gone.
    if (side === "guest") {
      await env.DB.prepare(
        "UPDATE together_rooms SET guest_id = NULL, guest_name = NULL WHERE code = ?",
      )
        .bind(code)
        .run();
      const after = await togetherRow(env, code);
      if (after) {
        await togetherPublish(env, togetherRoom(after, null, await togetherProgress(env, code)));
      }
      return json({ ok: true, room: null });
    }
    await env.DB.prepare("DELETE FROM together_race WHERE code = ?").bind(code).run();
    await env.DB.prepare("DELETE FROM together_rooms WHERE code = ?").bind(code).run();
    return json({ ok: true, room: null });
  }
  // A round that is already over is decided, so a late exit changes nothing.
  if (!togetherRoundOver(row)) {
    const column = side === "host" ? "host_left" : "guest_left";
    await env.DB.prepare(`UPDATE together_rooms SET ${column} = 1 WHERE code = ?`).bind(code).run();
  }
  const after = await togetherRow(env, code);
  if (!after) return json({ ok: true, room: null });
  // Leaving early forfeits the leaver's score; the player who stayed banks theirs.
  await togetherAwardScores(env, after);
  const room = togetherRoom(after, user.id, await togetherProgress(env, code));
  await togetherPublish(env, room);
  return json({ ok: true, room });
}

async function togetherTicket(request, user, env) {
  if (!sameOrigin(request)) throw new HttpError(403, "This request came from another site.");
  const body = await readJson(request, 2048);
  const room = typeof body.room === "string" ? body.room : "";
  const match = /^together:([A-HJ-NP-Z]{4})$/.exec(room);
  if (!match) throw new HttpError(400, "Unknown game room.");
  const row = await togetherRow(env, match[1]);
  if (!row) throw new HttpError(404, "That room does not exist.");
  togetherMember(row, user);
  if (!env.REALTIME) throw new HttpError(503, "Live play is not ready yet.");
  const ticket = await createRealtimeTicket(env, {
    room,
    userId: user.id,
    origin: new URL(request.url).origin,
  });
  return json(ticket, 200, { "cache-control": "private, no-store" });
}

async function api(request, env, url) {
  const path = url.pathname.replace(/\/+$/, "");
  const method = request.method.toUpperCase();

  if (path === "/api/health" && method === "GET") {
    return json({ ok: true, db: Boolean(env.DB), ai: true });
  }

  await ensureSchema(env);

  if (path === "/api/auth/session" && method === "GET") {
    const user = await currentUser(request, env);
    return json({ user: user ? publicUser(user) : null });
  }
  if (path === "/api/auth/signup" && method === "POST") return signUp(request, env);
  if (path === "/api/auth/signin" && method === "POST") return signIn(request, env);
  if (path === "/api/auth/signout" && method === "POST") return signOut(request, env);
  if (path === "/api/auth/forgot-password" && method === "POST") {
    return forgotPassword(request, env);
  }
  if (path === "/api/auth/reset-password" && method === "POST") {
    return resetPassword(request, env);
  }

  if (path === "/api/community" && method === "GET") return getCommunity(env);
  if (path === "/api/community" && method === "POST") {
    const user = await currentUser(request, env);
    if (!user) throw new HttpError(401, "Sign in to share a drink.");
    return shareCommunity(request, user, env);
  }
  if (path.startsWith("/api/community/") && method === "DELETE") {
    const user = await currentUser(request, env);
    if (!user) throw new HttpError(401, "Sign in to remove a drink.");
    return deleteCommunity(request, user, env, path.slice("/api/community/".length));
  }

  const user = await currentUser(request, env);
  if (path === "/api/state" && method === "GET") {
    if (!user) throw new HttpError(401, "Sign in to load your drinks.");
    return getState(user, env);
  }
  if (path === "/api/state" && method === "PUT") {
    if (!user) throw new HttpError(401, "Sign in to save your drinks.");
    return putState(request, user, env);
  }
  if (path === "/api/hearts" && method === "POST") {
    if (!user) throw new HttpError(401, "Sign in to heart a drink.");
    return heartDrink(request, user, env);
  }
  if (path === "/api/downloads" && method === "POST") {
    if (!user) throw new HttpError(401, "Sign in to keep a drink.");
    return keepDrink(request, user, env);
  }
  if (path === "/api/assistant" && method === "POST") {
    if (!user) throw new HttpError(401, "Sign in to use the AI drink maker.");
    return assistant(request, user, env);
  }
  if (path === "/api/wallet" && method === "GET") {
    if (!user) throw new HttpError(401, "Sign in to see your wallet.");
    return json(await walletFor(env, user.id));
  }
  if (path === "/api/wallet/earn" && method === "POST") {
    if (!user) throw new HttpError(401, "Sign in to keep your points.");
    return earnWallet(request, user, env);
  }
  if (path === "/api/market/buy" && method === "POST") {
    if (!user) throw new HttpError(401, "Sign in to buy a community recipe.");
    return buyMarketRecipe(request, user, env);
  }

  if (path === "/api/together/create" && method === "POST") {
    if (!user) throw new HttpError(401, "Sign in to play Pour Together.");
    return createTogether(request, user, env);
  }
  if (path === "/api/together/join" && method === "POST") {
    if (!user) throw new HttpError(401, "Sign in to play Pour Together.");
    return joinTogether(request, user, env);
  }
  if (path === "/api/together/room" && method === "GET") {
    if (!user) throw new HttpError(401, "Sign in to play Pour Together.");
    return getTogether(user, env, url);
  }
  if (path === "/api/together/start" && method === "POST") {
    if (!user) throw new HttpError(401, "Sign in to play Pour Together.");
    return startTogether(request, user, env);
  }
  if (path === "/api/together/pick" && method === "POST") {
    if (!user) throw new HttpError(401, "Sign in to play Pour Together.");
    return pickTogether(request, user, env);
  }
  if (path === "/api/together/serve" && method === "POST") {
    if (!user) throw new HttpError(401, "Sign in to play Pour Together.");
    return serveTogether(request, user, env);
  }
  if (path === "/api/together/empty" && method === "POST") {
    if (!user) throw new HttpError(401, "Sign in to play Pour Together.");
    return emptyTogether(request, user, env);
  }
  if (path === "/api/together/leave" && method === "POST") {
    if (!user) throw new HttpError(401, "Sign in to play Pour Together.");
    return leaveTogether(request, user, env);
  }
  if (path === "/api/realtime/ticket" && method === "POST") {
    if (!user) throw new HttpError(401, "Sign in to play Pour Together.");
    return togetherTicket(request, user, env);
  }

  throw new HttpError(404, "Not found.");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      const origin = appOrigin(request);
      if (request.method.toUpperCase() === "OPTIONS") {
        return new Response(null, {
          status: origin ? 204 : 403,
          headers: origin ? corsHeaders(origin) : {},
        });
      }
      let response;
      try {
        response = await api(request, env, url);
      } catch (error) {
        if (error instanceof HttpError) {
          response = json({ error: "request_failed", message: error.message }, error.status);
        } else {
          console.error("Pour API failed", error);
          response = json(
            { error: "server_error", message: "The server had a problem. Try again." },
            500,
          );
        }
      }
      return withCors(response, origin);
    }
    return env.ASSETS.fetch(request);
  },
};
