// Shared rules for every Pour game mode: a 60-second score rush.
// A finished drink earns points. A wrong, over or under pour costs time and
// points and dumps the glass, so the player starts that drink again.

/** Every round lasts one minute. */
export const GAME_DURATION_MS = 60_000;
/** Each mistake takes this much time off the player's round. */
export const MISTAKE_TIME_PENALTY_MS = 3_000;
/** Each mistake takes this many points off the player's score, down to zero. */
export const MISTAKE_POINT_PENALTY = 5;
/** Base points for one finished drink. Keep in step with POINTS.casual. */
export const DRINK_POINTS = 10;
/** Extra points for a drink finished with no mistake. */
export const PERFECT_DRINK_BONUS = 5;

export type MistakeKind = "wrong" | "overpour" | "underpour";
export type PourOutcome = "correct" | "wrong" | "overpour";
export type ServeOutcome = "complete" | "underpour";

type Recipe = { ingredients: { name: string }[] };

function neededCount(target: Recipe, name: string): number {
  return target.ingredients.filter((item) => item.name === name).length;
}

function pouredCount(picks: string[], name: string): number {
  return picks.filter((pick) => pick === name).length;
}

/**
 * Decide one tap. Ordered drinks (Casual, live race) only take the next recipe
 * item. Speed Pour takes any order. A tap past the recipe count is an overpour;
 * any other wrong tap is a wrong ingredient.
 */
export function classifyPour(
  target: Recipe,
  picks: string[],
  ingredient: string,
  ordered = true,
): PourOutcome {
  const needed = neededCount(target, ingredient);
  const poured = pouredCount(picks, ingredient);
  if (needed > 0 && poured >= needed) return "overpour";
  if (needed === 0) return "wrong";
  if (ordered) {
    const next = target.ingredients[picks.length]?.name;
    return next === ingredient ? "correct" : "wrong";
  }
  return "correct";
}

/** True when the glass holds exactly the recipe in the required order. */
export function isDrinkComplete(
  target: Recipe,
  picks: string[],
  ordered = true,
): boolean {
  if (picks.length !== target.ingredients.length) return false;
  if (ordered) {
    return target.ingredients.every((item, index) => picks[index] === item.name);
  }
  return target.ingredients.every(
    (item) => pouredCount(picks, item.name) === neededCount(target, item.name),
  );
}

/** Serving a glass before it is complete is an underpour. */
export function classifyServe(
  target: Recipe,
  picks: string[],
  ordered = true,
): ServeOutcome {
  return isDrinkComplete(target, picks, ordered) ? "complete" : "underpour";
}

/** Points for one served drink: base points plus the clean-pour bonus. */
export function pointsForDrink(mistakes = 0): number {
  return DRINK_POINTS + (mistakes === 0 ? PERFECT_DRINK_BONUS : 0);
}

/** A mistake never pushes the round score below zero. */
export function scoreAfterMistake(score: number): number {
  return Math.max(0, Math.floor(score) - MISTAKE_POINT_PENALTY);
}

/** A mistake adds time to the player's penalty clock. */
export function addMistakePenalty(penaltyMs: number): number {
  return Math.max(0, penaltyMs) + MISTAKE_TIME_PENALTY_MS;
}

/** Time left for one player after their own mistake penalties. */
export function timeLeftMs(roundEndsAt: number, now: number, penaltyMs = 0): number {
  return Math.max(0, roundEndsAt - now - Math.max(0, penaltyMs));
}

/** True when the player has no time left. */
export function isRoundOver(roundEndsAt: number, now: number, penaltyMs = 0): boolean {
  return timeLeftMs(roundEndsAt, now, penaltyMs) <= 0;
}

/** A short label for the mistake banner. */
export function mistakeLabel(kind: MistakeKind): string {
  if (kind === "overpour") return "Overpour";
  if (kind === "underpour") return "Underpour";
  return "Wrong ingredient";
}

/** The mistake banner text, including both costs. */
export function mistakeMessage(kind: MistakeKind): string {
  return `${mistakeLabel(kind)}! -${MISTAKE_TIME_PENALTY_MS / 1000} seconds and -${MISTAKE_POINT_PENALTY} points.`;
}

/** A round clock, from 1:00 down to 0:00. */
export function formatGameClock(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}
