// The Pour Together robot: a solo race that runs on this phone. It needs no
// second player, no room code and no network. The rules match the online race:
// four ingredients in order and 1.5 s for each wrong tap. Every drink uses the
// same core bar as Speed Pour, so both games share one bar.

import { BAR_BY_ID, type ItemId } from "./speed-pour";
import { TOGETHER_PENALTY_MS, type TogetherIngredient, type TogetherTarget } from "./together";

export const BOT_NAME = "Roby";

/** One Speed Pour bar item, written the way a recipe names it. */
function bar(id: ItemId): TogetherIngredient {
  const item = BAR_BY_ID[id];
  return { name: item.short, color: item.color };
}

/** Drinks the robot race can ask for. Each one uses four different bar items. */
export const BOT_TARGETS: TogetherTarget[] = [
  {
    name: "High Tide",
    glass: "Highball glass",
    ingredients: [bar("vodka"), bar("lime"), bar("tonic"), bar("mint")],
  },
  {
    name: "Whiskey Smash",
    glass: "Rocks glass",
    ingredients: [bar("whiskey"), bar("cola"), bar("orange_peel"), bar("cherry")],
  },
  {
    name: "Rum Runner",
    glass: "Tall glass",
    ingredients: [bar("rum"), bar("orange"), bar("lime"), bar("cherry")],
  },
  {
    name: "Garden Highball",
    glass: "Highball glass",
    ingredients: [bar("gin"), bar("tonic"), bar("lime_wedge"), bar("mint")],
  },
  {
    name: "Vodka Fizz",
    glass: "Tall glass",
    ingredients: [bar("vodka"), bar("orange"), bar("tonic"), bar("lime_wedge")],
  },
  {
    name: "Gin Snap",
    glass: "Coupe glass",
    ingredients: [bar("gin"), bar("orange"), bar("lime"), bar("cherry")],
  },
  {
    name: "Whiskey Cooler",
    glass: "Highball glass",
    ingredients: [bar("whiskey"), bar("orange"), bar("tonic"), bar("lime_wedge")],
  },
  {
    name: "Rum & Cola",
    glass: "Rocks glass",
    ingredients: [bar("rum"), bar("cola"), bar("mint"), bar("orange_peel")],
  },
  {
    name: "Margarita",
    glass: "Coupe glass",
    ingredients: [bar("tequila"), bar("triple_sec"), bar("lime"), bar("salt")],
  },
  {
    name: "Old Fashioned",
    glass: "Rocks glass",
    ingredients: [bar("bourbon"), bar("simple_syrup"), bar("bitters"), bar("orange_peel")],
  },
  {
    name: "Cosmopolitan",
    glass: "Martini glass",
    ingredients: [bar("vodka"), bar("triple_sec"), bar("cranberry"), bar("lime")],
  },
  {
    name: "Aperol Spritz",
    glass: "Highball glass",
    ingredients: [bar("prosecco"), bar("aperol"), bar("soda"), bar("orange_peel")],
  },
  {
    name: "Tom Collins",
    glass: "Highball glass",
    ingredients: [bar("gin"), bar("lemon"), bar("simple_syrup"), bar("soda")],
  },
  {
    name: "Espresso Martini",
    glass: "Martini glass",
    ingredients: [bar("vodka"), bar("coffee_liqueur"), bar("espresso"), bar("simple_syrup")],
  },
  {
    name: "Coffee Colada",
    glass: "Highball glass",
    ingredients: [bar("rum"), bar("coffee_liqueur"), bar("pineapple"), bar("coconut")],
  },
  {
    name: "Espresso Tonic",
    glass: "Highball glass",
    ingredients: [bar("gin"), bar("coffee_liqueur"), bar("espresso"), bar("tonic")],
  },
  {
    name: "Pineapple Spritz",
    glass: "Highball glass",
    ingredients: [bar("prosecco"), bar("aperol"), bar("pineapple"), bar("soda")],
  },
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
