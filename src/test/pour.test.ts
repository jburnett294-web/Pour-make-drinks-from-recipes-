import { describe, expect, it } from "vitest";

import { fillPercent, formatQty, isLocked, statusText } from "@/lib/pour";
import { RECIPES, type Recipe } from "@/lib/recipes";

function recipe(id: string): Recipe {
  const found = RECIPES.find((r) => r.id === id);
  if (!found) throw new Error(`missing recipe ${id}`);
  return found;
}

describe("recipe locks", () => {
  const none = { unlocked: false, owned: [] };

  it("keeps non-alcoholic recipes free", () => {
    expect(isLocked(recipe("lemonade"), none)).toBe(false);
    expect(isLocked(recipe("kiwispinachstarter"), none)).toBe(false);
  });

  it("locks alcoholic recipes until bought one by one", () => {
    expect(isLocked(recipe("margarita"), none)).toBe(true);
    const owned = { unlocked: false, owned: ["margarita"] };
    expect(isLocked(recipe("margarita"), owned)).toBe(false);
    expect(isLocked(recipe("mojito"), owned)).toBe(true);
  });

  it("opens community recipes only with the subscription", () => {
    expect(isLocked(recipe("hibiscusfizz"), { unlocked: false, owned: ["hibiscusfizz"] })).toBe(
      true,
    );
    expect(isLocked(recipe("hibiscusfizz"), { unlocked: true, owned: [] })).toBe(false);
    expect(isLocked(recipe("margarita"), { unlocked: true, owned: [] })).toBe(false);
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

  it("fills the glass to 88% once every liquid is in", () => {
    const r = recipe("margarita");
    const total = r.ing.reduce((sum, _i, k) => sum + fillPercent(r, k), 0);
    expect(total).toBeCloseTo(88);
  });
});

describe("status line", () => {
  it("counts down ingredients, then steps, then says ready", () => {
    const r = recipe("margarita");
    // The Margarita has five ingredients and three steps, so the counts follow that.
    expect(r.ing).toHaveLength(5);
    expect(r.steps).toHaveLength(3);
    expect(statusText(r, 0, 0)).toBe("5 ingredients left to add");
    expect(statusText(r, 2, 0)).toBe("3 ingredients left to add");
    expect(statusText(r, 5, 2)).toBe("All ingredients in. 1 step to go");
    expect(statusText(r, 5, 3)).toBe("Ready to serve. Enjoy your Margarita.");
  });
});
