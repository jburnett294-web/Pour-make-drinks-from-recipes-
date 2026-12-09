import { describe, expect, it } from "vitest";

import { fillPercent, formatQty, isLocked, statusText } from "@/lib/pour";
import { DIRTY_SODA_IDS, RECIPES, type Recipe } from "@/lib/recipes";

function recipe(id: string): Recipe {
  const found = RECIPES.find((r) => r.id === id);
  if (!found) throw new Error(`missing recipe ${id}`);
  return found;
}

describe("recipe locks", () => {
  const none = { unlocked: false, owned: [] };

  it("keeps the app's own drinks open without a checkout", () => {
    for (const id of DIRTY_SODA_IDS) {
      expect(isLocked(recipe(id), none)).toBe(false);
    }
  });

  it("opens community recipes only with the subscription", () => {
    expect(isLocked(recipe("hibiscusfizz"), { unlocked: false, owned: ["hibiscusfizz"] })).toBe(
      true,
    );
    expect(isLocked(recipe("hibiscusfizz"), { unlocked: true, owned: [] })).toBe(false);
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
});
