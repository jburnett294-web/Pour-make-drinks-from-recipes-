import { describe, expect, it } from "vitest";

import { CUSTOM_INGREDIENTS } from "@/lib/drink-catalogue";
import { AMOUNT_BY_CATEGORY, CAPACITY, glassFor, methodFor } from "@/lib/drink-rules";
import { RECIPES } from "@/lib/recipes";

// The community drinks are built with the custom page's rules: the same bar list,
// the same pour sizes, the same glass and the same steps.

const community = RECIPES.filter((recipe) => recipe.cat === "comm");
const bar = new Map<string, (typeof CUSTOM_INGREDIENTS)[number]>(
  CUSTOM_INGREDIENTS.map((item) => [item.label, item]),
);
const ouncesOf = (ml: number) => Math.round((ml / 29.5735) * 4) / 4;

describe("community drinks follow the builder rules", () => {
  it("holds 100 drinks, each with its own id and a maker", () => {
    expect(community).toHaveLength(100);
    expect(new Set(community.map((recipe) => recipe.id)).size).toBe(100);
    expect(community.every((recipe) => Boolean(recipe.by))).toBe(true);
  });

  it("pours only bar-list ingredients in the builder's amounts", () => {
    for (const recipe of community) {
      for (const item of recipe.ing) {
        const entry = bar.get(item.n);
        expect(entry, `${recipe.name}: ${item.n}`).toBeTruthy();
        if (item.u === "ml") {
          expect(
            Math.abs(item.a / 29.5735 - (AMOUNT_BY_CATEGORY[entry!.category] ?? 0)) < 0.03,
            `${recipe.name}: ${item.a} mL of ${item.n}`,
          ).toBe(true);
        }
      }
    }
  });

  it("fits the glass, and names the glass and the method the rules give", () => {
    for (const recipe of community) {
      const total = recipe.ing.reduce((sum, item) => sum + (item.u === "ml" ? ouncesOf(item.a) : 0), 0);
      expect(total, recipe.name).toBeLessThanOrEqual(CAPACITY);
      expect(recipe.glass, recipe.name).toBe(glassFor(total));
      const method = methodFor(
        recipe.ing.map((item) => ({ category: bar.get(item.n)?.category ?? "other" })),
      );
      expect(recipe.steps[1]!.startsWith(method === "shake" ? "Shake" : "Stir"), recipe.name).toBe(true);
      expect(recipe.steps[2]!.toLowerCase(), recipe.name).toContain(glassFor(total).toLowerCase());
    }
  });

  it("marks a drink alcoholic only when it pours a spirit, liqueur or wine", () => {
    for (const recipe of community) {
      const boozy = recipe.ing.some((item) =>
        ["liquors", "liqueurs", "wines"].includes(bar.get(item.n)?.category ?? ""),
      );
      expect(recipe.na, recipe.name).toBe(!boozy);
    }
  });
});
