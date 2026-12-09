import { describe, expect, it } from "vitest";

import { planDrink, type CatalogueItem } from "@/lib/drink-builder";

const BAR: readonly CatalogueItem[] = [
  { id: "tequila", label: "Tequila", color: "#E6E8C5", category: "liquors" },
  { id: "orange-liqueur", label: "Orange liqueur", color: "#E89136", category: "liqueurs" },
  { id: "lime-juice", label: "Lime juice", color: "#B7D97A", category: "juices" },
  { id: "strawberry", label: "Strawberry", color: "#D94A55", category: "garnishes" },
  { id: "club-soda", label: "Club soda", color: "#BCE5EF", category: "mixers" },
];

const ids = (request: string) =>
  planDrink(request, BAR)?.pours.map((pour) => pour.id) ?? [];

describe("drink builder", () => {
  it("reads the ingredients out of a whole sentence", () => {
    const plan = planDrink(
      "hey i have these ingredients strawberries , limes , tequila , and mango juice what can i make out of that",
      BAR,
    );
    expect(plan).not.toBeNull();
    expect(plan!.pours.map((pour) => pour.label)).toEqual([
      "Strawberry",
      "Lime juice",
      "Tequila",
      "Mango",
    ]);
    // "limes" is the bar's lime juice, and mango is not in the bar, so it is guessed.
    expect(ids("hey i have strawberries, limes, tequila, and mango juice what can i make")).toEqual([
      "strawberry",
      "lime-juice",
      "tequila",
      "guessed-mango",
    ]);
  });

  it("reads a plural word as the bar's singular name", () => {
    const plan = planDrink("orange liqueurs and tequila", BAR)!;
    expect(plan.pours.map((pour) => pour.id)).toContain("orange-liqueur");
    // A liqueur is not guessed as an unknown pour.
    expect(plan.pours.every((pour) => pour.known)).toBe(true);
  });

  it("pours a guessed ingredient as a juice and marks it unknown", () => {
    const plan = planDrink("mango juice", BAR)!;
    expect(plan.pours).toHaveLength(1);
    expect(plan.pours[0]).toMatchObject({ label: "Mango", known: false, amount: 2, category: "other" });
  });

  it("names the drink from the spirit, the fruit and a citrus squeeze", () => {
    const plan = planDrink("tequila, limes and mango juice", BAR)!;
    expect(plan.name).toBe("Tequila Mango Sour");
    expect(plan.method).toBe("shake");
    expect(plan.glass).toBe("Rocks glass");
  });

  it("writes steps that use the ingredients it found", () => {
    const plan = planDrink("tequila, lime and strawberries", BAR)!;
    expect(plan.steps).toHaveLength(4);
    expect(plan.steps[0]).toContain("1.5 oz tequila");
    expect(plan.steps[1]).toBe("Shake with ice for 10 seconds.");
    expect(plan.steps[3]).toBe("Garnish with strawberry.");
  });

  it("stirs a drink made only of spirits", () => {
    const plan = planDrink("tequila", BAR)!;
    expect(plan.method).toBe("stir");
    expect(plan.steps[1]).toBe("Stir with ice for 15 seconds.");
    expect(plan.glass).toBe("Cocktail glass");
  });

  it("keeps the pour inside the glass", () => {
    const plan = planDrink("tequila tequila tequila mango mango mango lime lime lime soda soda soda", BAR)!;
    expect(plan.totalOz).toBeLessThanOrEqual(18);
  });

  it("asks again when the sentence names nothing", () => {
    expect(planDrink("", BAR)).toBeNull();
    expect(planDrink("what can i make?", BAR)).toBeNull();
  });
});
