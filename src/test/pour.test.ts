import { describe, expect, it } from "vitest";

import { creatorEarnings, fillPercent, formatQty, isAlcoholic, isLocked, liquidColor, matchesFilter, needsSubscription, seasonalPeriodAt, statusText } from "@/lib/pour";
import { DIRTY_SODA_IDS, RECIPES, SEASONAL_PERIODS, type Recipe } from "@/lib/recipes";

function recipe(id: string): Recipe {
  const found = RECIPES.find((r) => r.id === id);
  if (!found) throw new Error(`missing recipe ${id}`);
  return found;
}

describe("creator share", () => {
  it("pays the maker a quarter of every 99-cent sale", () => {
    expect(creatorEarnings(0)).toBe(0);
    expect(creatorEarnings(1)).toBe(0.25);
    expect(creatorEarnings(4)).toBe(1);
    expect(creatorEarnings(85)).toBe(21.25);
  });
});

describe("liquid colour", () => {
  it("never pours a clear liquid", () => {
    for (const item of RECIPES.flatMap((entry) => entry.ing)) {
      expect(liquidColor(item.n, item.c)).not.toBe("transparent");
    }
  });

  it("keeps the colour the recipe gives", () => {
    expect(liquidColor("Lime juice", "#123456")).toBe("#123456");
  });

  it("gives each kind of juice its own colour", () => {
    expect(liquidColor("Cucumber juice")).toBe("#DCEAC0");
    expect(liquidColor("Cranberry juice")).toBe("#C6485A");
    expect(liquidColor("Sparkling water")).toBe("#DCEFF7");
    expect(liquidColor("Something else")).toBe("#E8D9B8");
  });
});

describe("recipe locks", () => {
  const none = { unlocked: false, owned: [] };

  it("keeps the app's own drinks open without a checkout", () => {
    for (const id of DIRTY_SODA_IDS) {
      expect(isLocked(recipe(id), none)).toBe(false);
    }
  });

  it("does not lock a non-alcoholic drink that names a spirit", () => {
    const naBoozy: Recipe = {
      ...recipe("dirtycherrycola"),
      id: "test-na-rum",
      na: true,
      free: false,
      ing: [{ n: "Rum extract", a: 2, u: "dashes" }],
    };
    expect(isLocked(naBoozy, none)).toBe(false);
    // The same drink without the non-alcoholic mark still locks.
    expect(isLocked({ ...naBoozy, na: false }, none)).toBe(true);
  });

  it("opens community recipes only with the subscription", () => {
    expect(isLocked(recipe("hibiscusfizz"), { unlocked: false, owned: ["hibiscusfizz"] })).toBe(
      true,
    );
    expect(isLocked(recipe("hibiscusfizz"), { unlocked: true, owned: [] })).toBe(false);
  });

  it("opens seasonal drinks only with the subscription", () => {
    const seasonal: Recipe = {
      ...recipe("dirtycherrycola"),
      id: "test-seasonal",
      seasonal: "festive",
    };
    expect(needsSubscription(seasonal)).toBe(true);
    expect(isLocked(seasonal, none)).toBe(true);
    // A one-off purchase does not open it; Seasonal goes with Pour Plus, like Community.
    expect(isLocked(seasonal, { unlocked: false, owned: ["test-seasonal"] })).toBe(true);
    expect(isLocked(seasonal, { unlocked: true, owned: [] })).toBe(false);
  });
});

describe("seasonal calendar", () => {
  const at = (month: number, day: number) => seasonalPeriodAt(new Date(2026, month - 1, day));

  it("puts each date in its window", () => {
    expect(at(12, 10)?.id).toBe("festive");
    expect(at(1, 1)?.id).toBe("festive");
    expect(at(2, 14)?.id).toBe("valentine");
    expect(at(4, 20)?.id).toBe("spring");
    expect(at(7, 4)?.id).toBe("summer");
    expect(at(10, 31)?.id).toBe("autumn");
  });

  it("gives every window ten drinks", () => {
    for (const period of SEASONAL_PERIODS) {
      expect(RECIPES.filter((item) => item.seasonal === period.id)).toHaveLength(10);
    }
  });

  it("shows only the drinks of the current window", () => {
    const festive = RECIPES.find((item) => item.seasonal === "festive")!;
    const valentine = RECIPES.find((item) => item.seasonal === "valentine")!;
    expect(matchesFilter(festive, "seasonal", new Date(2026, 11, 10))).toBe(true);
    expect(matchesFilter(valentine, "seasonal", new Date(2026, 11, 10))).toBe(false);
    expect(matchesFilter(valentine, "seasonal", new Date(2026, 1, 14))).toBe(true);
    expect(matchesFilter(festive, "seasonal", new Date(2026, 1, 14))).toBe(false);
  });
});

describe("one rule for alcoholic", () => {
  it("keeps a non-alcoholic drink out of Boozy and out of the lock", () => {
    const naBoozy: Recipe = {
      ...recipe("dirtycherrycola"),
      id: "test-na-rum",
      na: true,
      free: false,
      ing: [{ n: "Rum extract", a: 2, u: "dashes" }],
    };
    expect(isAlcoholic(naBoozy)).toBe(false);
    expect(matchesFilter(naBoozy, "boozy")).toBe(false);
    expect(matchesFilter(naBoozy, "alc")).toBe(false);
    expect(isLocked(naBoozy, { unlocked: false, owned: [] })).toBe(false);
  });

  it("puts the same drinks in Boozy and in Alcoholic", () => {
    for (const r of RECIPES) {
      expect(matchesFilter(r, "boozy")).toBe(isAlcoholic(r));
      expect(matchesFilter(r, "alc")).toBe(isAlcoholic(r));
    }
  });

  it("locks every drink the Boozy filter shows", () => {
    for (const r of RECIPES) {
      if (!matchesFilter(r, "boozy") || r.cat === "comm") continue;
      expect(isLocked(r, { unlocked: false, owned: [] })).toBe(true);
    }
  });

  it("keeps the maker's own marks on a saved mix", () => {
    // A spirit reads boozy on its own, but the maker's marks win once they are set.
    const mine: Recipe = {
      id: "custom-test",
      name: "Mine",
      na: false,
      glass: "Rocks glass",
      ing: [{ n: "Vodka", a: 50, u: "ml" }],
      steps: [],
    };
    expect(matchesFilter(mine, "boozy")).toBe(true);

    const marked: Recipe = { ...mine, character: { healthy: true, sweet: false, boozy: false } };
    expect(matchesFilter(marked, "healthy")).toBe(true);
    expect(matchesFilter(marked, "boozy")).toBe(false);
    expect(isAlcoholic(marked)).toBe(false);
  });
});

describe("amounts", () => {
  it("scales with servings and converts ml to quarter ounces", () => {
    const tequila = { n: "Tequila blanco", a: 60, u: "ml" };
    expect(formatQty(tequila, 1, false)).toBe("60 mL");
    expect(formatQty(tequila, 3, false)).toBe("180 mL");
    expect(formatQty(tequila, 1, true)).toBe("2 oz");
    expect(formatQty({ n: "Mint", a: 8, u: "leaves" }, 2, true)).toBe("16 leaves");
  });

  it("shows a quarter ounce for a small amount, never zero", () => {
    expect(formatQty({ n: "Bitters", a: 1, u: "ml" }, 1, true)).toBe("0.25 oz");
    expect(formatQty({ n: "Bitters", a: 5, u: "ml" }, 1, true)).toBe("0.25 oz");
    expect(formatQty({ n: "Bitters", a: 0, u: "ml" }, 1, true)).toBe("0 oz");
    expect(formatQty({ n: "Bitters", a: 1, u: "ml" }, 1, false)).toBe("1 mL");
  });

  it("fills the glass bar by bar until every liquid is in", () => {
    const r = recipe("dirtycherrycola");
    // Cola, cream, grenadine: the lime wedge and the ice add no liquid.
    const bars = r.ing.map((_ingredient, index) => Number(fillPercent(r, index).toFixed(1)));
    expect(bars).toEqual([74.1, 9.3, 4.6, 0, 0]);
    // The three liquids fill 88% of the glass between them.
    const total = r.ing.reduce((sum, _i, k) => sum + fillPercent(r, k), 0);
    expect(total).toBeCloseTo(88);
  });
});

describe("status line", () => {
  it("counts down ingredients, then steps, then says ready", () => {
    const r = recipe("dirtycherrycola");
    const total = r.ing.length;
    expect(total).toBeGreaterThan(0);
    expect(r.steps.length).toBeGreaterThan(1);
    expect(statusText(r, 0, 0)).toBe(`${total} ingredients left to add`);
    expect(statusText(r, 2, 0)).toBe(`${total - 2} ingredients left to add`);
    expect(statusText(r, total, r.steps.length - 1)).toBe("All ingredients in. 1 step to go");
    expect(statusText(r, total, r.steps.length)).toBe(`Ready to serve. Enjoy your ${r.name}.`);
  });

  it("never counts below zero", () => {
    const r = recipe("dirtycherrycola");
    expect(statusText(r, r.ing.length, r.steps.length + 2)).toBe(
      `Ready to serve. Enjoy your ${r.name}.`,
    );
    expect(statusText(r, r.ing.length + 3, r.steps.length - 1)).toBe(
      "All ingredients in. 1 step to go",
    );
  });
});
