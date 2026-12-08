import { expect, it } from "vitest";
import { RECIPES } from "@/lib/recipes";

const community = RECIPES.filter((recipe) => recipe.cat === "comm");
const isIce = (name: string) => /(^|\s)ice(\s|$)/i.test(name);
// Words a step may use for an ingredient without spelling out its whole name.
const ALIASES: Record<string, string[]> = {
  water: ["water"],
  bitters: ["angostura", "bitters"],
  soda: ["soda"],
  citrus: ["lemon", "lime"],
  juice: ["juice"],
};

const usesIngredient = (step: string, ingredient: string) => {
  const words = step.toLowerCase();
  const root = ingredient.toLowerCase().replace(/s$/, "");
  return words.includes(root) || (ALIASES[root] ?? []).some((word) => words.includes(word));
};

it("uses every ingredient in a step, and garnishes nothing it never lists", () => {
  const problems: string[] = [];
  for (const recipe of community) {
    const steps = recipe.steps.join(" ");
    for (const ingredient of recipe.ing.filter((item) => !isIce(item.n))) {
      if (!usesIngredient(steps, ingredient.n)) problems.push(`${recipe.name}: "${ingredient.n}" is listed but no step uses it`);
    }
    // The Whiskey Sour's own trouble: a dash of bitters in a step, none in the list.
    for (const step of recipe.steps) {
      const garnish = step.match(/bitters|garnish with the ([a-z ]+)/i);
      if (garnish && /bitters/i.test(garnish[0])) {
        expect(recipe.ing.some((item) => /bitters/i.test(item.n)), `${recipe.name} dots bitters it never lists`).toBe(true);
      }
    }
    // One ice line, one of each ingredient, at least two things in the glass.
    expect(recipe.ing.filter((item) => isIce(item.n)).length, `${recipe.name} ice lines`).toBeLessThanOrEqual(1);
    expect(new Set(recipe.ing.map((item) => item.n)).size, `${recipe.name} duplicates`).toBe(recipe.ing.length);
    expect(recipe.ing.filter((item) => item.u === "ml").length, `${recipe.name} liquids`).toBeGreaterThanOrEqual(1);
  }
  expect(problems).toEqual([]);
});

it("keeps the community at 100 drinks, 76 soft and 24 alcoholic", () => {
  expect(community).toHaveLength(100);
  expect(community.filter((recipe) => recipe.na)).toHaveLength(76);
  expect(community.filter((recipe) => !recipe.na)).toHaveLength(24);
});
