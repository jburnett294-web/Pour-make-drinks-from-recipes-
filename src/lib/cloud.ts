// Accounts and shared data for Pour.
// A signed-in person keeps their drinks on the server, so two phones see one bar.
// Without an account the app still runs the old way: everything stays in this browser.

import type { EarnKind, WalletInfo } from "./points";
import type { ProfileIconId } from "@/components/pour/ProfileIcons";
import type { BartenderLook } from "./bartender";
import { sanitizeProfileLook, type GlassSkinId, type ProfileLook, type ProfileThemeId } from "./shop";
import { normalizeHandle, type Relationship } from "./social";

export type CloudUser = {
  id: string;
  name: string;
  handle: string;
  email: string;
};

export type CloudIngredient = {
  id: string;
  label: string;
  color: string;
  ounces: number;
  amount?: number;
  unit?: "oz" | "pinch" | "garnish" | "dash" | "piece" | "cup";
};

export type CloudDrink = {
  id: string;
  name: string;
  by: string;
  description?: string;
  ingredients: CloudIngredient[];
  totalOz: number;
  glass: string;
  method: "shake" | "stir";
  steps?: string[];
  character?: { healthy: boolean; sweet: boolean; boozy: boolean };
  likes: number;
  downloads: number;
  addedAt: number;
};

export type CloudResult<T> = { ok: true; value: T } | { ok: false; message: string; status: number };

// The phone build replaces this name with the live site address. The web build
// leaves it alone and calls its own origin.
declare const __POUR_API_URL__: string;
const API_BASE = (typeof __POUR_API_URL__ === "string" ? __POUR_API_URL__ : "").trim();
const TOKEN_KEY = "pourToken";
const CLOUD_DRINKS_KEY = "pourCloudDrinks";

/** The browser keys that make up one person's bar. */
const STATE_KEYS = [
  "pourPlus",
  "pourFavorites",
  "pourOwned",
  "pourDownloaded",
  "pourPersonalMade",
  "pourLiked",
  "pourCommunityMade",
  "pourPinnedCustom",
  "pourPinnedRecipes",
  "pourCategories",
  "pourHiddenCategories",
  "pourRemovedDrinks",
  "pourMin",
] as const;

let currentUser: CloudUser | null = null;
let lastSent = "";
let syncTimer: number | null = null;
let syncStarted = false;

function store(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function readToken(): string {
  try {
    return store()?.getItem(TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}

function writeToken(token: string | null) {
  const box = store();
  if (!box) return;
  try {
    if (token) box.setItem(TOKEN_KEY, token);
    else box.removeItem(TOKEN_KEY);
  } catch {
    // A missing token only costs a sign-in on the next visit.
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const token = readToken();
  if (token) headers.set("authorization", `Bearer ${token}`);

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: "same-origin",
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const body = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : null;
    const message = body && typeof body["message"] === "string" ? body["message"] : "";
    throw new CloudError(message || "The server could not answer. Try again.", response.status);
  }
  return payload as T;
}

export class CloudError extends Error {
  status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = "CloudError";
    this.status = status;
  }
}

function cloudFailure<T>(error: unknown): CloudResult<T> {
  return {
    ok: false,
    status: error instanceof CloudError ? error.status : 0,
    message:
      error instanceof CloudError
        ? error.message
        : "Could not reach the server. Check your connection and try again.",
  };
}

export function cloudUser(): CloudUser | null {
  return currentUser;
}

/** The shared drinks last read from the server, ready before React mounts. */
export function cloudDrinksFromCache(): CloudDrink[] {
  const raw = store()?.getItem(CLOUD_DRINKS_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is CloudDrink => {
      if (!entry || typeof entry !== "object") return false;
      const drink = entry as Partial<CloudDrink>;
      return (
        typeof drink.id === "string" &&
        typeof drink.name === "string" &&
        typeof drink.by === "string" &&
        Array.isArray(drink.ingredients) &&
        typeof drink.totalOz === "number" &&
        typeof drink.glass === "string" &&
        (drink.method === "shake" || drink.method === "stir")
      );
    });
  } catch {
    return [];
  }
}

function cacheDrinks(drinks: CloudDrink[]) {
  try {
    store()?.setItem(CLOUD_DRINKS_KEY, JSON.stringify(drinks.slice(0, 200)));
  } catch {
    // The board still works for this visit.
  }
}

function snapshot(): Record<string, string> {
  const box = store();
  const data: Record<string, string> = {};
  if (!box) return data;
  for (const key of STATE_KEYS) {
    const value = box.getItem(key);
    if (value !== null) data[key] = value;
  }
  return data;
}

function hydrate(data: Record<string, unknown>) {
  const box = store();
  if (!box) return;
  for (const key of STATE_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(data, key)) continue;
    const value = data[key];
    try {
      if (typeof value === "string") box.setItem(key, value);
      else box.removeItem(key);
    } catch {
      // A full store keeps the old value for this visit.
    }
  }
}

async function pullCommunity(): Promise<CloudDrink[]> {
  const payload = await request<{ drinks?: ServerDrink[] }>("/api/community");
  const drinks = Array.isArray(payload.drinks) ? payload.drinks.map(flattenDrink) : [];
  cacheDrinks(drinks);
  // The open app takes the new board without a reload.
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("pour:community", { detail: drinks }));
  }
  return drinks;
}

/**
 * Reads the session and, when signed in, fills this browser from the account.
 * A new account takes the local bar as its first saved state.
 */
export async function bootstrap(): Promise<{
  user: CloudUser | null;
  offline: boolean;
  drinks: CloudDrink[];
}> {
  let drinks: CloudDrink[] = [];
  try {
    const session = await request<{ user: CloudUser | null }>("/api/auth/session");
    currentUser = session.user ?? null;
    if (currentUser) {
      const state = await request<{ data: Record<string, unknown> | null; updatedAt: number }>(
        "/api/state",
      );
      if (state.data && Object.keys(state.data).length > 0) {
        hydrate(state.data);
        lastSent = JSON.stringify(snapshot());
      } else {
        const local = snapshot();
        lastSent = JSON.stringify(local);
        await request("/api/state", { method: "PUT", body: JSON.stringify({ data: local }) });
      }
    }
    drinks = await pullCommunity();
    return { user: currentUser, offline: false, drinks };
  } catch {
    return { user: currentUser, offline: true, drinks };
  }
}

export async function signIn(email: string, password: string): Promise<CloudResult<CloudUser>> {
  try {
    const payload = await request<{ user: CloudUser; token?: string }>("/api/auth/signin", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    if (payload.token) writeToken(payload.token);
    currentUser = payload.user;
    return { ok: true, value: payload.user };
  } catch (error) {
    return {
      ok: false,
      status: error instanceof CloudError ? error.status : 0,
      message:
        error instanceof CloudError
          ? error.message
          : "Could not reach the server. Check your connection and try again.",
    };
  }
}

export async function signUp(
  name: string,
  handle: string,
  email: string,
  password: string,
): Promise<CloudResult<CloudUser>> {
  try {
    const payload = await request<{ user: CloudUser; token?: string }>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({ name, handle, email, password }),
    });
    if (payload.token) writeToken(payload.token);
    currentUser = payload.user;
    return { ok: true, value: payload.user };
  } catch (error) {
    return {
      ok: false,
      status: error instanceof CloudError ? error.status : 0,
      message:
        error instanceof CloudError
          ? error.message
          : "Could not reach the server. Check your connection and try again.",
    };
  }
}

export async function signOut(): Promise<void> {
  try {
    await request("/api/auth/signout", { method: "POST" });
  } catch {
    // A failed call still signs this device out.
  }
  currentUser = null;
  lastSent = "";
  writeToken(null);
  if (syncTimer !== null) {
    window.clearInterval(syncTimer);
    syncTimer = null;
    syncStarted = false;
  }
}

/** Asks the server for a one-time security code. The reply stays generic. */
export async function requestPasswordReset(email: string): Promise<CloudResult<{ message: string }>> {
  try {
    const payload = await request<{ message?: string }>("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
    return {
      ok: true,
      value: {
        message: payload.message || "If that email has an account, a security code is on its way.",
      },
    };
  } catch (error) {
    return cloudFailure<{ message: string }>(error);
  }
}

/** Checks the email code on the server and stores the new password as a hash. */
export async function resetPassword(
  email: string,
  code: string,
  password: string,
): Promise<CloudResult<{ message: string }>> {
  try {
    const payload = await request<{ message?: string }>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ email, code, password }),
    });
    return {
      ok: true,
      value: {
        message: payload.message || "Your password is changed. Sign in with your new password.",
      },
    };
  } catch (error) {
    return cloudFailure<{ message: string }>(error);
  }
}

/** Sends this browser's bar to the account when it changed. */
export async function syncNow(keepalive = false): Promise<void> {
  if (!currentUser) return;
  const data = snapshot();
  const serialized = JSON.stringify(data);
  if (serialized === lastSent) return;
  try {
    await request("/api/state", {
      method: "PUT",
      body: JSON.stringify({ data }),
      ...(keepalive ? { keepalive: true } : {}),
    });
    lastSent = serialized;
  } catch {
    // The next tick tries again.
  }
}

/** Mirrors changes every few seconds, so two phones meet without a refresh. */
export function startSync(): void {
  if (syncStarted || typeof window === "undefined") return;
  syncStarted = true;
  syncTimer = window.setInterval(() => {
    void syncNow();
  }, 5000);
  window.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void syncNow(true);
    else void refreshCommunity();
  });
  window.addEventListener("pagehide", () => {
    void syncNow(true);
  });
}

type ServerDrink = {
  id: string;
  name: string;
  by: string;
  recipe?: Partial<CloudDrink> | null;
  likes?: number;
  downloads?: number;
  addedAt?: number;
};

/** The server keeps the drink in `recipe`; the app wants it flat. */
function flattenDrink(row: ServerDrink): CloudDrink {
  const recipe = row.recipe ?? {};
  return {
    ...recipe,
    id: row.id,
    name: row.name,
    by: row.by,
    ingredients: Array.isArray(recipe.ingredients) ? recipe.ingredients : [],
    totalOz: Number(recipe.totalOz) || 0,
    glass: typeof recipe.glass === "string" ? recipe.glass : "",
    method: recipe.method === "shake" ? "shake" : "stir",
    likes: Number(row.likes) || 0,
    downloads: Number(row.downloads) || 0,
    addedAt: Number(row.addedAt) || 0,
  };
}

export async function shareDrinkToCloud(drink: unknown): Promise<CloudDrink> {
  const payload = await request<{ drink: ServerDrink }>("/api/community", {
    method: "POST",
    body: JSON.stringify({ drink }),
  });
  const shared = flattenDrink(payload.drink);
  const cached = cloudDrinksFromCache();
  cacheDrinks([shared, ...cached.filter((entry) => entry.id !== shared.id)]);
  return shared;
}

export async function heartDrinkInCloud(id: string, liked: boolean): Promise<number> {
  const payload = await request<{ likes: number }>("/api/hearts", {
    method: "POST",
    body: JSON.stringify({ drinkId: id, liked }),
  });
  const cached = cloudDrinksFromCache().map((entry) =>
    entry.id === id ? { ...entry, likes: payload.likes } : entry,
  );
  cacheDrinks(cached);
  return payload.likes;
}

export async function recordDownloadInCloud(id: string): Promise<number> {
  const payload = await request<{ downloads: number }>("/api/downloads", {
    method: "POST",
    body: JSON.stringify({ drinkId: id }),
  });
  const cached = cloudDrinksFromCache().map((entry) =>
    entry.id === id ? { ...entry, downloads: payload.downloads } : entry,
  );
  cacheDrinks(cached);
  return payload.downloads;
}

export async function refreshCommunity(): Promise<CloudDrink[]> {
  try {
    return await pullCommunity();
  } catch {
    return cloudDrinksFromCache();
  }
}

/** The signed-in person's wallet: balance, bought recipes and earnings. */
export async function fetchWallet(): Promise<WalletInfo> {
  return request<WalletInfo>("/api/wallet");
}

/** Asks the server to bank one game reward. The server sets the amount by kind. */
export async function claimPoints(
  kind: EarnKind,
  eventId: string,
): Promise<{ wallet: WalletInfo; awarded: number }> {
  return request<{ wallet: WalletInfo; awarded: number }>("/api/wallet/earn", {
    method: "POST",
    body: JSON.stringify({ kind, eventId }),
  });
}

/** Banks the final score of one one-minute round. The server caps the amount. */
export async function claimScorePoints(
  amount: number,
  eventId: string,
): Promise<{ wallet: WalletInfo; awarded: number }> {
  return request<{ wallet: WalletInfo; awarded: number }>("/api/wallet/earn", {
    method: "POST",
    body: JSON.stringify({ kind: "score", amount, eventId }),
  });
}

/** Buys one community recipe with points. The server pays its maker at once. */
export async function buyMarketRecipe(
  drinkId: string,
): Promise<{ wallet: WalletInfo; creator: string; price: number }> {
  return request<{ wallet: WalletInfo; creator: string; price: number }>("/api/market/buy", {
    method: "POST",
    body: JSON.stringify({ drinkId }),
  });
}

/* ------------------------------------------------ people, profiles and friends */

export type CloudPublicProfile = {
  handle: string;
  name: string;
  icon: ProfileIconId;
  bartender: BartenderLook;
  theme: ProfileThemeId;
  glassSkin: GlassSkinId;
  bio: string;
  drinks: number;
  hearts: number;
  downloads: number;
  friends: number;
  since: number;
  relationship: Relationship;
};

export type CloudFriends = {
  friends: CloudPublicProfile[];
  incoming: CloudPublicProfile[];
  outgoing: CloudPublicProfile[];
};

type ServerPerson = {
  handle?: string;
  name?: string;
  icon?: string;
  bartender?: unknown;
  theme?: string;
  glassSkin?: string;
  bio?: string;
  drinks?: number;
  hearts?: number;
  downloads?: number;
  friends?: number;
  since?: number;
  relationship?: string;
};

function relationshipOf(value: unknown): Relationship {
  if (value === "self" || value === "friends" || value === "outgoing" || value === "incoming") return value;
  return "none";
}

function cloudPerson(raw: ServerPerson, relationship: Relationship): CloudPublicProfile {
  const look = sanitizeProfileLook({
    icon: raw.icon,
    bartender: raw.bartender,
    theme: raw.theme,
    glassSkin: raw.glassSkin,
    bio: raw.bio,
  });
  const handle = normalizeHandle(String(raw.handle ?? ""));
  return {
    handle,
    name: typeof raw.name === "string" && raw.name.trim() ? raw.name.trim() : handle.replace(/^@/, ""),
    icon: look.icon,
    bartender: look.bartender,
    theme: look.theme,
    glassSkin: look.glassSkin,
    bio: look.bio,
    drinks: Math.max(0, Number(raw.drinks) || 0),
    hearts: Math.max(0, Number(raw.hearts) || 0),
    downloads: Math.max(0, Number(raw.downloads) || 0),
    friends: Math.max(0, Number(raw.friends) || 0),
    since: Math.max(0, Number(raw.since) || 0),
    relationship,
  };
}

/** Every Pour account with a public profile, newest first. */
export async function fetchUsers(query = ""): Promise<CloudPublicProfile[]> {
  const suffix = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
  const payload = await request<{ users?: ServerPerson[] }>(`/api/users${suffix}`);
  return Array.isArray(payload.users)
    ? payload.users
        .filter((entry) => normalizeHandle(String(entry.handle ?? "")) !== "")
        .map((entry) => cloudPerson(entry, relationshipOf(entry.relationship)))
    : [];
}

/** One public profile, as another person sees it. */
export async function fetchUserProfile(handle: string): Promise<CloudPublicProfile> {
  const clean = handle.replace(/^@/, "");
  const payload = await request<{ profile?: ServerPerson | null }>(
    `/api/users/${encodeURIComponent(clean)}`,
  );
  if (!payload.profile) throw new CloudError("That profile was not found.", 404);
  return cloudPerson(payload.profile, relationshipOf(payload.profile.relationship));
}

/** The signed-in person's saved look, or null before the first save. */
export async function fetchMyProfile(): Promise<ProfileLook | null> {
  const payload = await request<{ profile?: ServerPerson | null }>("/api/profile");
  if (!payload.profile) return null;
  return sanitizeProfileLook(payload.profile);
}

/** Saves the signed-in person's icon, theme, glass skin and bio. */
export async function saveCloudProfile(profile: ProfileLook): Promise<ProfileLook> {
  const payload = await request<{ profile?: ServerPerson }>("/api/profile", {
    method: "PUT",
    body: JSON.stringify(profile),
  });
  return sanitizeProfileLook(payload.profile ?? profile);
}

/** The signed-in person's friends and friend requests. */
export async function fetchFriends(): Promise<CloudFriends> {
  const payload = await request<{
    friends?: ServerPerson[];
    incoming?: ServerPerson[];
    outgoing?: ServerPerson[];
  }>("/api/friends");
  const list = (rows: ServerPerson[] | undefined, fallback: Relationship) =>
    Array.isArray(rows)
      ? rows
          .filter((entry) => normalizeHandle(String(entry.handle ?? "")) !== "")
          .map((entry) => cloudPerson(entry, relationshipOf(entry.relationship) === "none" ? fallback : relationshipOf(entry.relationship)))
      : [];
  return {
    friends: list(payload.friends, "friends"),
    incoming: list(payload.incoming, "incoming"),
    outgoing: list(payload.outgoing, "outgoing"),
  };
}

/** Asks another account to be friends. An incoming request accepts at once. */
export async function sendFriendRequest(handle: string): Promise<Relationship> {
  const payload = await request<{ relationship?: string }>("/api/friends/request", {
    method: "POST",
    body: JSON.stringify({ handle }),
  });
  return relationshipOf(payload.relationship);
}

/** Accepts or declines a friend request from another account. */
export async function respondFriendRequest(handle: string, accept: boolean): Promise<Relationship> {
  const payload = await request<{ relationship?: string }>("/api/friends/respond", {
    method: "POST",
    body: JSON.stringify({ handle, accept }),
  });
  return relationshipOf(payload.relationship);
}

/** Removes a friend, or cancels a request that is still waiting. */
export async function removeFriend(handle: string): Promise<Relationship> {
  const payload = await request<{ relationship?: string }>("/api/friends/remove", {
    method: "POST",
    body: JSON.stringify({ handle }),
  });
  return relationshipOf(payload.relationship);
}

/** Buys one Community shop item with points. */
export async function buyShopItem(itemId: string): Promise<{ wallet: WalletInfo; itemId: string }> {
  return request<{ wallet: WalletInfo; itemId: string }>("/api/shop/buy", {
    method: "POST",
    body: JSON.stringify({ itemId }),
  });
}
