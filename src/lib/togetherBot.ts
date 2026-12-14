// The Pour Together robot: a solo race that runs on this phone. It needs no
// second player, no room code and no network. The rules match the online race:
// four ingredients in order, eight tiles, and 1.5 s for each wrong tap.

import {
  shuffledTiles,
  TOGETHER_PENALTY_MS,
  type TogetherIngredient,
  type TogetherTarget,
} from "./together";

export const BOT_NAME = "Roby";

/** Drinks the robot race can ask for. Each one uses four ingredients. */
export const BOT_TARGETS: TogetherTarget[] = [
  {
    name: "Lime Spritz",
    glass: "Highball glass",
    ingredients: [
      { name: "Lime juice", color: "#E1EDA0" },
      { name: "Soda water", color: "#DCEFF7" },
      { name: "Simple syrup", color: "#E9E2C6" },
      { name: "Mint", color: "#42A86B" },
    ],
  },
  {
    name: "Sunset Cooler",
    glass: "Tall glass",
    ingredients: [
      { name: "Orange juice", color: "#F2B45F" },
      { name: "Grenadine", color: "#B02A3A" },
      { name: "Soda water", color: "#DCEFF7" },
      { name: "Lime juice", color: "#E1EDA0" },
    ],
  },
  {
    name: "Ginger Mule",
    glass: "Mug",
    ingredients: [
      { name: "Ginger ale", color: "#E4C66D" },
      { name: "Lime juice", color: "#E1EDA0" },
      { name: "Simple syrup", color: "#E9E2C6" },
      { name: "Mint", color: "#42A86B" },
    ],
  },
  {
    name: "Berry Fizz",
    glass: "Rocks glass",
    ingredients: [
      { name: "Cranberry juice", color: "#C6485A" },
      { name: "Soda water", color: "#DCEFF7" },
      { name: "Lime juice", color: "#E1EDA0" },
      { name: "Simple syrup", color: "#E9E2C6" },
    ],
  },
  {
    name: "Pineapple Punch",
    glass: "Coupe glass",
    ingredients: [
      { name: "Pineapple juice", color: "#F3D06B" },
      { name: "Coconut cream", color: "#EFE9D6" },
      { name: "Lime juice", color: "#E1EDA0" },
      { name: "Grenadine", color: "#B02A3A" },
    ],
  },
  {
    name: "Tonic Twist",
    glass: "Highball glass",
    ingredients: [
      { name: "Tonic water", color: "#DCEFF7" },
      { name: "Lime juice", color: "#E1EDA0" },
      { name: "Bitters", color: "#7A3929" },
      { name: "Simple syrup", color: "#E9E2C6" },
    ],
  },
];

/** The wrong tiles on the table. Four of these join the four right ones. */
export const BOT_DISTRACTORS: TogetherIngredient[] = [
  { name: "Orange juice", color: "#F2B45F" },
  { name: "Tonic water", color: "#DCEFF7" },
  { name: "Ginger ale", color: "#E4C66D" },
  { name: "Cranberry juice", color: "#C6485A" },
  { name: "Cola", color: "#6B4A34" },
  { name: "Coconut cream", color: "#EFE9D6" },
  { name: "Grenadine", color: "#B02A3A" },
  { name: "Pineapple juice", color: "#F3D06B" },
  { name: "Grapefruit juice", color: "#F0A28C" },
  { name: "Bitters", color: "#7A3929" },
];

export type BotPlan = {
  /** The robot's four taps, with the time after "go" for each. */
  picks: { at: number; name: string }[];
  /** When the robot taps Serve. */
  serveAt: number;
  /** One wrong tap is likely. The rule adds 1.5 s to its time. */
  penaltyMs: number;
  /** What the result card shows for the robot. */
  finishMs: number;
};

/** A different drink each time, so a race does not repeat the last order. */
export function botTarget(previous?: string, random: () => number = Math.random): TogetherTarget {
  const pool = BOT_TARGETS.filter((target) => target.name !== previous);
  const list = pool.length ? pool : BOT_TARGETS;
  return list[Math.min(list.length - 1, Math.floor(random() * list.length))]!;
}

/** Eight tiles: the four right ones and four wrong ones, in a new order. */
export function botTiles(
  target: TogetherTarget,
  random: () => number = Math.random,
): TogetherIngredient[] {
  const used = new Set(target.ingredients.map((item) => item.name.toLowerCase()));
  const extras = BOT_DISTRACTORS.filter((item) => !used.has(item.name.toLowerCase())).slice(0, 4);
  return shuffledTiles([...target.ingredients, ...extras], random);
}

/**
 * The robot's race plan. It taps four times, then serves, in about 4 to 10 s.
 * The plan is fixed at the start, so its glass fills on time even if a tap on
 * this phone makes the screen wait.
 */
export function botPlan(target: TogetherTarget, random: () => number = Math.random): BotPlan {
  // The robot builds the drink in recipe order, like the player must.
  const order = target.ingredients.map((item) => item.name);
  let at = 700 + Math.round(random() * 1200);
  const picks = order.map((name) => {
    const pick = { at, name };
    at += 600 + Math.round(random() * 1000);
    return pick;
  });
  const serveAt = at + 500 + Math.round(random() * 800);
  const penaltyMs = random() < 0.35 ? TOGETHER_PENALTY_MS : 0;
  return { picks, serveAt, penaltyMs, finishMs: serveAt + penaltyMs };
}

/** The names in the robot's glass at a moment after "go". */
export function botPicksAt(plan: BotPlan, elapsed: number): string[] {
  return plan.picks.filter((pick) => elapsed >= pick.at).map((pick) => pick.name);
}
