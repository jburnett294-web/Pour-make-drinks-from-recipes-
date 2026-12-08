import { describe, expect, it } from "vitest";

// The Pour Playground measures a pour by its ingredient group: a measured pour adds
// 0.5 oz to the glass, and seasonings, herbs, bitters and garnishes add a portion
// without changing the fill. These are the rules the "Serve" button depends on:
// the total must land exactly on a marked glass line.
const GLASS_MARKS = [6, 8, 12, 16];

const MEASURED = ["liquors", "liqueurs", "juices", "mixers", "wines", "syrups", "other", "ice"];
const PORTIONS = ["seasonings", "herbs", "bitters", "garnishes"];

function totalOz(categories: string[]): number {
  return categories.reduce((total, category) => total + (PORTIONS.includes(category) ? 0 : 0.5), 0);
}

function targetGlass(total: number): number | undefined {
  return GLASS_MARKS.find((ounces) => ounces === total);
}

describe("custom drink pours", () => {
  it("adds half an ounce per measured pour", () => {
    expect(totalOz(["liquors"])).toBe(0.5);
    expect(totalOz(["liquors", "juices", "mixers"])).toBe(1.5);
    expect(MEASURED.every((category) => totalOz([category]) === 0.5)).toBe(true);
  });

  it("adds nothing for seasonings, herbs, bitters and garnishes", () => {
    expect(PORTIONS.every((category) => totalOz([category]) === 0)).toBe(true);
    expect(totalOz(["liquors", "seasonings", "garnishes"])).toBe(0.5);
  });

  it("lands on a glass line only at an exact multiple of a marked size", () => {
    expect(targetGlass(totalOz(Array(12).fill("liquors")))).toBe(6);
    expect(targetGlass(totalOz(Array(16).fill("liquors")))).toBe(8);
    expect(targetGlass(totalOz(Array(24).fill("liquors")))).toBe(12);
    expect(targetGlass(totalOz(Array(32).fill("liquors")))).toBe(16);
    expect(targetGlass(totalOz(Array(13).fill("liquors")))).toBeUndefined();
    expect(targetGlass(totalOz(Array(40).fill("liquors")))).toBeUndefined();
  });

  it("cannot serve an empty glass, even with portions only", () => {
    const canServe = (categories: string[]) =>
      targetGlass(totalOz(categories)) !== undefined &&
      categories.some((category) => !PORTIONS.includes(category));
    expect(canServe([])).toBe(false);
    expect(canServe(["seasonings", "garnishes"])).toBe(false);
    expect(canServe(Array(12).fill("liquors"))).toBe(true);
  });
});
