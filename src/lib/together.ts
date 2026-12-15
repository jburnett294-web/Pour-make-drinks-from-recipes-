// Pour Together: a 1v1 speed race. The server owns the room, the target, the
// picks, the penalties and the final time; this module only talks to it.

import {
  BAR_BY_ID,
  BAR_ITEMS,
  DRINKS,
  GAME_GLASSES,
  orderPours,
  type Drink,
} from "./speed-pour";

export type TogetherIngredient = { name: string; color: string };

/** One wrong tap costs this much time. The server adds it in the online race. */
export const TOGETHER_PENALTY_MS = 1500;

/**
 * The Pour Together bar: the same twelve items as Speed Pour, in bar order.
 * Four pourer bottles, four mixer bottles and four garnish bowls stay on the
 * bar in every Pour Together mode.
 */
export const TOGETHER_BAR: TogetherIngredient[] = BAR_ITEMS.map((item) => ({
  name: item.short,
  color: item.color,
}));

/** The pour colour for one bar item, for the layers in a glass. */
export function togetherColor(name: string): string {
  return TOGETHER_BAR.find((item) => item.name === name)?.color ?? "#DCEFF7";
}

export type TogetherTarget = {
  name: string;
  glass: string;
  /** Every pour in build order. A repeated name needs another tap of that item. */
  ingredients: TogetherIngredient[];
};

/** One grouped line on the recipe ticket, with how many pours it needs. */
export type TogetherRecipePart = {
  name: string;
  color: string;
  count: number;
  done: number;
  left: number;
  next: boolean;
};

export type TogetherPlayer = { id: string; name: string } | null;

export type TogetherRoom = {
  code: string;
  host: TogetherPlayer;
  guest: TogetherPlayer;
  startAt: number | null;
  target: TogetherTarget | null;
  /** The twelve bar items shown on the bar. */
  tiles: TogetherIngredient[];
  /** The names each player has picked, in the recipe order. */
  picks: { host: string[]; guest: string[] };
  /** The wrong taps each player made. The server adds the penalty. */
  wrongs: { host: number; guest: number };
  penaltyMs: number;
  /** The server clock when it built this room. */
  now: number;
  served: { host: number | null; guest: number | null };
  /** A player who backed out. The other player wins by default. */
  left: { host: boolean; guest: boolean };
  winner: "host" | "guest" | null;
  you: "host" | "guest";
};

/** A failed game request. The status lets the screen tell "gone" from "try again". */
export class TogetherRequestError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "TogetherRequestError";
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const options: RequestInit = { credentials: "same-origin", cache: "no-store" };
  if (init.method) options.method = init.method;
  if (init.body) {
    options.body = init.body;
    options.headers = { "content-type": "application/json" };
  }
  const response = await fetch(path, options);
  const payload = (await response.json().catch(() => null)) as { message?: string } | null;
  if (!response.ok) {
    throw new TogetherRequestError(
      payload?.message || "The game server did not answer.",
      response.status,
    );
  }
  return payload as T;
}

export async function createTogetherRoom(): Promise<string> {
  const answer = await request<{ code: string }>("/api/together/create", { method: "POST" });
  return answer.code;
}

export async function joinTogetherRoom(code: string): Promise<void> {
  await request("/api/together/join", { method: "POST", body: JSON.stringify({ code }) });
}

export async function fetchTogetherRoom(code: string): Promise<TogetherRoom> {
  const answer = await request<{ room: TogetherRoom }>(
    `/api/together/room?code=${encodeURIComponent(code)}`,
  );
  return answer.room;
}

export async function startTogetherRace(code: string): Promise<TogetherRoom> {
  const answer = await request<{ room: TogetherRoom }>("/api/together/start", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
  return answer.room;
}

/**
 * Send one tap. The server says if it was right and counts the penalty.
 * A phone never sends a time.
 */
export async function pickTogetherIngredient(
  code: string,
  ingredient: string,
): Promise<{ room: TogetherRoom; correct: boolean; penaltyMs: number }> {
  return request<{ room: TogetherRoom; correct: boolean; penaltyMs: number }>(
    "/api/together/pick",
    { method: "POST", body: JSON.stringify({ code, ingredient }) },
  );
}

/** Ask the server to time this glass. The server reads its own clock. */
export async function serveTogetherRace(code: string): Promise<TogetherRoom> {
  const answer = await request<{ room: TogetherRoom }>("/api/together/serve", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
  return answer.room;
}

/** Pour the glass out and start the four picks again. The time keeps running. */
export async function emptyTogetherGlass(code: string): Promise<TogetherRoom> {
  const answer = await request<{ room: TogetherRoom }>("/api/together/empty", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
  return answer.room;
}

/**
 * Leave the room. In a race the other player wins by default. In the lobby
 * the seat opens again, so a new friend can join.
 */
export async function leaveTogetherRace(code: string): Promise<TogetherRoom | null> {
  const answer = await request<{ room?: TogetherRoom | null }>("/api/together/leave", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
  return answer.room ?? null;
}

/** The next ingredient in the build order, or null when the glass is full. */
export function nextTogetherStep(
  target: TogetherTarget | null | undefined,
  picks: string[],
): string | null {
  return target?.ingredients[picks.length]?.name ?? null;
}

/** How many taps each bar item needs for one drink. */
export function togetherCounts(
  target: TogetherTarget | null | undefined,
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of target?.ingredients ?? []) {
    counts[item.name] = (counts[item.name] ?? 0) + 1;
  }
  return counts;
}

/**
 * The recipe ticket as one line per ingredient, with its pour count and
 * progress. A drink that needs two vodkas shows one vodka line with ×2.
 */
export function togetherRecipeParts(
  target: TogetherTarget | null | undefined,
  picks: string[],
): TogetherRecipePart[] {
  if (!target) return [];
  const next = nextTogetherStep(target, picks);
  const poured: Record<string, number> = {};
  for (const name of picks) poured[name] = (poured[name] ?? 0) + 1;
  const seen = new Set<string>();
  const parts: TogetherRecipePart[] = [];
  for (const item of target.ingredients) {
    if (seen.has(item.name)) continue;
    seen.add(item.name);
    const count = target.ingredients.filter((entry) => entry.name === item.name).length;
    const done = Math.min(count, poured[item.name] ?? 0);
    const left = count - done;
    parts.push({
      name: item.name,
      color: item.color,
      count,
      done,
      left,
      next: left > 0 && item.name === next,
    });
  }
  return parts;
}

/** Turn one Speed Pour order book drink into a Pour Together target. */
export function togetherTargetFromDrink(drink: Drink): TogetherTarget {
  return {
    name: drink.name,
    glass: GAME_GLASSES[drink.glass].name,
    ingredients: orderPours(drink).map((id) => {
      const item = BAR_BY_ID[id];
      return { name: item.short, color: item.color };
    }),
  };
}

/** A random drink from the order book, never the same one twice in a row. */
export function randomTogetherDrink(
  previousName?: string,
  random: () => number = Math.random,
): Drink {
  const pool = DRINKS.filter((drink) => drink.name !== previousName);
  const list = pool.length ? pool : DRINKS;
  return list[Math.min(list.length - 1, Math.max(0, Math.floor(random() * list.length)))]!;
}

/** A random drink target for Casual Pour and other single-drink modes. */
export function randomTogetherTarget(
  previousName?: string,
  random: () => number = Math.random,
): TogetherTarget {
  return togetherTargetFromDrink(randomTogetherDrink(previousName, random));
}

/** A new order for the tiles, without changing the list that was given. */
export function shuffledTiles<T>(tiles: T[], random: () => number = Math.random): T[] {
  const out = [...tiles];
  for (let at = out.length - 1; at > 0; at -= 1) {
    const swap = Math.floor(random() * (at + 1));
    [out[at], out[swap]] = [out[swap]!, out[at]!];
  }
  return out;
}

/** A race time for the screen, in seconds with one decimal. */
export function formatRaceTime(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return "—";
  return `${(Math.max(0, ms) / 1000).toFixed(1)} s`;
}
