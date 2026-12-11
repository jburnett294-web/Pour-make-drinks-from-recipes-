import { expect, it } from "vitest";

import { glassFor } from "@/lib/drink-rules";
import { RECIPES } from "@/lib/recipes";

const community = RECIPES.filter((recipe) => recipe.cat === "comm");
const ouncesOf = (ml: number) => Math.round((ml / 29.5735) * 4) / 4;
const totalOf = (recipe: (typeof community)[number]) =>
  recipe.ing.reduce((sum, item) => sum + (item.u === "ml" ? ouncesOf(item.a) : 0), 0);

it("serves every community drink in the glass the builder's rule gives", () => {
  expect(community).toHaveLength(100);
  for (const recipe of community) {
    const glass = glassFor(totalOf(recipe));
    expect(recipe.glass, recipe.name).toBe(glass);
    // The steps name the same glass, so the drink screen and the card agree.
    expect(recipe.steps[2]!.toLowerCase(), recipe.name).toContain(glass.toLowerCase());
  }
  // The builder's three glasses all appear on the board.
  expect(new Set(community.map((recipe) => recipe.glass)).size).toBe(3);
  expect(community.every((recipe) => ["Cocktail glass", "Rocks glass", "Highball glass"].includes(recipe.glass))).toBe(true);
});

it("shakes or stirs every community drink, and says which", () => {
  for (const recipe of community) {
    expect(
      recipe.steps.some((step) => /^(Shake|Stir) with ice/.test(step)),
      recipe.name,
    ).toBe(true);
  }
});
