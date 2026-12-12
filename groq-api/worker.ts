import { askAdvancedAssistant } from "@/server/advanced-assistant";

// The standalone API for the phone build. The key is a server secret, never in the APK.
type Env = {
  GROQ_API_KEY?: string;
  GROQ_MODEL?: string;
};

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-oss-120b";
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 20;
const hits = new Map<string, number[]>();

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Pour-Plus",
  "Access-Control-Max-Age": "86400",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < RATE_WINDOW_MS);
  hits.set(ip, recent);
  if (recent.length >= RATE_LIMIT) return true;
  recent.push(now);
  return false;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }

    const url = new URL(request.url);
    if (url.pathname !== "/api/advanced-assistant") {
      return json({ error: "not_found", message: "Not found." }, 404);
    }
    if (request.method === "GET") {
      return json({ ok: true, configured: Boolean(env.GROQ_API_KEY) });
    }
    if (request.method !== "POST") {
      return json({ error: "method_not_allowed", message: "Use POST." }, 405);
    }

    // The app's Pour Plus is a local demo. This marker only stops casual calls.
    if (request.headers.get("x-pour-plus") !== "1") {
      return json({ error: "pour_plus_required", message: "Advanced needs Pour Plus." }, 402);
    }

    let body: unknown = null;
    try {
      body = await request.json();
    } catch {
      return json({ error: "invalid_request", message: "Send a drink request." }, 400);
    }
    const message =
      body && typeof body === "object" && typeof (body as { message?: unknown }).message === "string"
        ? (body as { message: string }).message.trim()
        : "";
    if (!message) {
      return json({ error: "invalid_request", message: "Tell me what you have first." }, 400);
    }
    if (message.length > 500) {
      return json({ error: "invalid_request", message: "Keep the request short." }, 400);
    }

    const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
    if (limited(ip)) {
      return json(
        { error: "busy", message: "Too many advanced requests. Wait a minute, or use Offline." },
        429,
      );
    }

    const key = env.GROQ_API_KEY;
    if (!key) {
      return json(
        { error: "not_configured", message: "Advanced is not available yet. Use Offline until it is set up." },
        503,
      );
    }

    // The existing helper writes the same prompt and validates the answer. This
    // small fetch replaces its Lovable address with Groq, so the app rules stay.
    const groqFetch: typeof fetch = async (_input, init) => {
      const requestInit = init ?? {};
      const headers = new Headers(requestInit.headers);
      headers.set("Authorization", `Bearer ${key}`);
      headers.set("Content-Type", "application/json");
      return fetch(GROQ_URL, { ...requestInit, headers });
    };

    const result = await askAdvancedAssistant(message, {
      apiKey: key,
      model: env.GROQ_MODEL?.trim() || DEFAULT_MODEL,
      gatewayFetch: groqFetch,
      // The model then returns one JSON object, which the app can always read.
      jsonMode: true,
    });
    if (!result.ok) return json({ error: result.code, message: result.message }, result.status);
    return json(result.answer);
  },
};
