import { expect, it } from "vitest";
import { RECIPES } from "@/lib/recipes";

const community = RECIPES.filter((recipe) => recipe.cat === "comm");

it("fills the community with a hundred drinks", () => {
  expect(community).toHaveLength(100);
  expect(new Set(community.map((recipe) => recipe.id)).size).toBe(100);
});

it("keeps the mix at about three quarters healthy to one quarter alcoholic", () => {
  const healthy = community.filter((recipe) => recipe.na);
  const alcoholic = community.filter((recipe) => !recipe.na);
  expect(healthy).toHaveLength(76);
  expect(alcoholic).toHaveLength(24);
  // 76 healthy against 24 alcoholic: three quarters, give or take a drink.
  expect(healthy.length / community.length).toBeGreaterThan(0.74);
  expect(healthy.length / community.length).toBeLessThan(0.77);
});

it("gives every drink an author and a glass", () => {
  for (const recipe of community) {
    expect(recipe.by, recipe.name).toBeTruthy();
    expect(recipe.glass, recipe.name).toBeTruthy();
    expect(recipe.ing.length, recipe.name).toBeGreaterThan(1);
    expect(recipe.steps.length, recipe.name).toBeGreaterThan(1);
  }
});
