import { expect, it } from "vitest";

import { TOGETHER_PENALTY_MS } from "@/lib/together";
import { BOT_TARGETS, botPicksAt, botPlan, botTarget, botTiles } from "@/lib/togetherBot";

it("puts four right tiles and four wrong tiles on the table", () => {
  const target = BOT_TARGETS[0]!;
  const tiles = botTiles(target, () => 0.5);
  expect(tiles).toHaveLength(8);
  for (const item of target.ingredients) {
    expect(tiles.some((tile) => tile.name === item.name)).toBe(true);
  }
  expect(target.ingredients).toHaveLength(4);
  // The target keeps its order: the table only makes a copy.
  expect(target.ingredients.map((item) => item.name)).toEqual([
    "Lime juice",
    "Soda water",
    "Simple syrup",
    "Mint",
  ]);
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
