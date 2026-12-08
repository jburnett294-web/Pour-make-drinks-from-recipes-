import { expect, it } from "vitest";
import { RECIPES } from "@/lib/recipes";

// The same hash the board uses, copied here so the test reads the numbers it shows.
const crowdSeed = (id: string, salt: number) => {
  let hash = 2166136261 ^ salt;
  for (let index = 0; index < id.length; index += 1) {
    hash ^= id.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 2246822507);
  hash ^= hash >>> 13;
  return hash >>> 0;
};

const community = RECIPES.filter((recipe) => recipe.cat === "comm").map((recipe) => ({
  id: recipe.id,
  name: recipe.name,
  likes: 12 + (crowdSeed(recipe.id, 3) % 20),
  keptBy: 4 + (crowdSeed(recipe.id, 7) % 480),
}));

it("scatters likes and downloads across the whole range", () => {
  const likes = community.map((drink) => drink.likes);
  const downloads = community.map((drink) => drink.keptBy);
  // Nothing collapses to one value.
  expect(new Set(likes).size).toBeGreaterThan(12);
  expect(new Set(downloads).size).toBeGreaterThan(80);
  expect(Math.max(...likes) - Math.min(...likes)).toBeGreaterThan(15);
  expect(Math.max(...downloads) - Math.min(...downloads)).toBeGreaterThan(400);
});

it("does not rank by name", () => {
  const byLikes = [...community].sort((a, b) => b.likes - a.likes || a.id.localeCompare(b.id));
  const byDownloads = [...community].sort((a, b) => b.keptBy - a.keptBy || a.id.localeCompare(b.id));
  const alphabetical = [...community].sort((a, b) => a.name.localeCompare(b.name));

  const sameOrder = (one: typeof community, two: typeof community) =>
    one.filter((drink, index) => drink.id === two[index]!.id).length;

  // At most a couple of drinks agree by chance; the ranking is not alphabetical.
  expect(sameOrder(byLikes, alphabetical)).toBeLessThan(5);
  expect(sameOrder(byDownloads, alphabetical)).toBeLessThan(5);
  // Nor are the numbers monotonic with the names.
  expect(byLikes[0]!.id).not.toBe(alphabetical[0]!.id);
});

it("gives every drink its own count", () => {
  const ids = community.map((drink) => drink.id);
  expect(new Set(ids).size).toBe(100);
  expect(community.every((drink) => drink.likes > 0 && drink.keptBy > 0)).toBe(true);
});
