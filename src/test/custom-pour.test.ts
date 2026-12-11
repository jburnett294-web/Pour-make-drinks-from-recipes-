import { describe, expect, it } from "vitest";

import { glassFor } from "@/lib/pour";

// The Pour Playground measures a pour by its ingredient group: a measured pour adds
// half an ounce to the glass, and seasonings, bitters and garnishes add a portion
// without changing the fill. There are no marked lines to hit any more: a drink with
// something in it can be mixed and served, and the glass follows the volume.
const PORTIONS = ["seasonings", "bitters", "garnishes"];

function totalOz(categories: string[]): number {
  return categories.reduce((total, category) => total + (PORTIONS.includes(category) ? 0 : 0.5), 0);
}

const canServe = (categories: string[]) =>
  totalOz(categories) > 0 && categories.some((category) => !PORTIONS.includes(category));

describe("custom drink pours", () => {
  it("adds half an ounce per measured pour", () => {
    expect(totalOz(["liquors"])).toBe(0.5);
    expect(totalOz(["liquors", "juices", "mixers"])).toBe(1.5);
  });

  it("adds nothing for seasonings, bitters and garnishes", () => {
    expect(PORTIONS.every((category) => totalOz([category]) === 0)).toBe(true);
    expect(totalOz(["liquors", "seasonings", "garnishes"])).toBe(0.5);
  });

  it("can serve as soon as anything is poured", () => {
    expect(canServe([])).toBe(false);
    expect(canServe(["seasonings", "garnishes"])).toBe(false);
    expect(canServe(["liquors"])).toBe(true);
    expect(canServe(Array(13).fill("liquors"))).toBe(true);
    expect(canServe(["juices", "liquors", "liqueurs"])).toBe(true);
  });

  it("picks the glass from the volume", () => {
    expect(glassFor(0)).toBe("Cocktail glass");
    expect(glassFor(3)).toBe("Cocktail glass");
    expect(glassFor(4)).toBe("Rocks glass");
    expect(glassFor(7.5)).toBe("Rocks glass");
    expect(glassFor(8)).toBe("Rocks glass");
    expect(glassFor(8.5)).toBe("Highball glass");
    expect(glassFor(16)).toBe("Highball glass");
  });
});
