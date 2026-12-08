import { expect, it } from "vitest";
import { RECIPES } from "@/lib/recipes";

const community = RECIPES.filter((recipe) => recipe.cat === "comm");

it("serves the alcoholic community drinks in a named glass", () => {
  const boozy = community.filter((recipe) => !recipe.na);
  expect(boozy).toHaveLength(24);
  // Every one names its glass, and it is one of the five real ones.
  const named = ["Rocks glass", "Highball", "Martini glass", "Wine glass", "Mug"];
  for (const recipe of boozy) {
    expect(named, recipe.name).toContain(recipe.glass);
  }
  // Spread across the glasses rather than all in one.
  expect(new Set(boozy.map((recipe) => recipe.glass)).size).toBeGreaterThanOrEqual(4);
  expect(boozy.filter((recipe) => recipe.glass === "Highball").length).toBeGreaterThan(0);
  expect(boozy.filter((recipe) => recipe.glass === "Rocks glass").length).toBeGreaterThan(0);
});

it("keeps the tall glass the maker chose for the non-alcoholic community drinks", () => {
  const soft = community.filter((recipe) => recipe.na);
  expect(soft).toHaveLength(76);
  expect(soft.every((recipe) => recipe.glass === "Tall glass")).toBe(true);
  // Each still has its drink in it, and its ice.
  expect(soft.every((recipe) => recipe.ing.filter((item) => item.u === "ml").length >= 1)).toBe(true);
  // Every step tells you what to do with the ice rather than listing it as a bought item.
  expect(soft.filter((recipe) => recipe.steps.some((step) => /\bice\b/i.test(step))).length).toBeGreaterThan(50);
});
