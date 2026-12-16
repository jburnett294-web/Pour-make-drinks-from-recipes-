import { expect, it } from "vitest";

import { BAR_ITEMS } from "@/lib/speed-pour";
import { TOGETHER_BAR, TOGETHER_PENALTY_MS } from "@/lib/together";
import { BOT_TARGETS, botPicksAt, botPlan, botTarget } from "@/lib/togetherBot";

it("puts the 36 core bar items on the shelves, in bar order", () => {
  expect(TOGETHER_BAR).toHaveLength(36);
  expect(TOGETHER_BAR.map((item) => item.name)).toEqual([
    "Vodka",
    "Gin",
    "Whiskey",
    "Rum",
    "Bourbon",
    "Tequila",
    "Brandy",
    "Triple sec",
    "Campari",
    "Sweet verm.",
    "Dry verm.",
    "Aperol",
    "Prosecco",
    "Coffee liq.",
    "Cola",
    "Tonic",
    "Orange",
    "Lime",
    "Soda",
    "Ginger beer",
    "Cranberry",
    "Lemon",
    "Simple syrup",
    "Bitters",
    "Grenadine",
    "Pineapple",
    "Coconut",
    "Espresso",
    "Lime wedge",
    "Mint",
    "Cherry",
    "Orange peel",
    "Lemon wedge",
    "Olive",
    "Salt",
    "Sugar",
  ]);
  expect(TOGETHER_BAR.map((item) => item.color)).toEqual(BAR_ITEMS.map((item) => item.color));
});

it("builds every robot drink from four different bar items in recipe order", () => {
  const barNames = new Set(TOGETHER_BAR.map((item) => item.name));
  for (const target of BOT_TARGETS) {
    expect(target.ingredients).toHaveLength(4);
    expect(new Set(target.ingredients.map((item) => item.name)).size).toBe(4);
    for (const item of target.ingredients) {
      expect(barNames.has(item.name)).toBe(true);
    }
  }
  // The first drink keeps its build order: step 1 to step 4.
  expect(BOT_TARGETS[0]!.ingredients.map((item) => item.name)).toEqual(["Vodka", "Lime", "Tonic", "Mint"]);
  // Classic cocktails from the core bar are in the robot's order book too.
  expect(BOT_TARGETS.some((target) => target.name === "Margarita")).toBe(true);
  expect(BOT_TARGETS.some((target) => target.name === "Espresso Martini")).toBe(true);
});

it("gives the robot four taps in recipe order and a serve after them", () => {
  const target = BOT_TARGETS[1]!;
  const plan = botPlan(target, () => 0.5);
  expect(plan.picks).toHaveLength(4);
  // The build order matters, so the robot taps the recipe from step 1 to step 4.
  expect(plan.picks.map((pick) => pick.name)).toEqual(
    target.ingredients.map((item) => item.name),
  );
  for (let at = 1; at < plan.picks.length; at += 1) {
    expect(plan.picks[at]!.at).toBeGreaterThan(plan.picks[at - 1]!.at);
  }
  expect(plan.serveAt).toBeGreaterThan(plan.picks[3]!.at);
  expect(plan.finishMs).toBe(plan.serveAt + plan.penaltyMs);
  expect([0, TOGETHER_PENALTY_MS]).toContain(plan.penaltyMs);
  // A fair race: a quick player can win, a slow player can lose.
  expect(plan.finishMs).toBeGreaterThan(3000);
  expect(plan.finishMs).toBeLessThan(11000);
});

it("shows each pick in the robot glass only when its time comes", () => {
  const target = BOT_TARGETS[2]!;
  const plan = botPlan(target, () => 0.5);
  expect(botPicksAt(plan, 0)).toEqual([]);
  expect(botPicksAt(plan, plan.picks[2]!.at)).toHaveLength(3);
  expect(botPicksAt(plan, plan.serveAt)).toHaveLength(4);
});

it("does not give the same drink twice in a row", () => {
  const first = botTarget(undefined, () => 0);
  const next = botTarget(first.name, () => 0);
  expect(next.name).not.toBe(first.name);
});
