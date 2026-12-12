import { describe, expect, it } from "vitest";

import { CUSTOM_INGREDIENTS } from "@/lib/drink-catalogue";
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

  it("adds the mixer at the end, not twice", () => {
    const plan = planDrink("gin and sour mix", CUSTOM_INGREDIENTS)!;
    expect(plan.steps[0]).toContain("gin");
    expect(plan.steps[0]).not.toContain("sour mix");
    expect(plan.steps[2]).toBe("Strain into a rocks glass, then top with sour mix.");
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

  it("fills a named rocks glass to its standard 8 oz", () => {
    const plan = planDrink("I got watermelon, gin and I want it in a rocks glass", CUSTOM_INGREDIENTS)!;
    expect(plan).not.toBeNull();
    // The glass words are not poured as ingredients.
    expect(plan.pours.map((pour) => pour.label)).toEqual(["Watermelon juice", "Gin"]);
    expect(plan.glass).toBe("Rocks glass");
    expect(plan.totalOz).toBe(8);
    // A standard rocks pour: 2 oz spirit, the rest juice.
    expect(plan.pours.find((pour) => pour.id === "gin")!.amount).toBe(2);
    expect(plan.pours.find((pour) => pour.id === "watermelon-juice")!.amount).toBe(6);
    expect(plan.steps[0]).toContain("2 oz gin");
    expect(plan.steps[2]).toContain("rocks glass");
  });

  it("fills a highball and a cocktail glass to their own sizes", () => {
    const highball = planDrink("gin and tonic in a highball glass", CUSTOM_INGREDIENTS)!;
    expect(highball.glass).toBe("Highball glass");
    expect(highball.totalOz).toBe(12);
    expect(highball.pours.find((pour) => pour.id === "gin")!.amount).toBe(2.5);

    const cocktail = planDrink("vodka and cranberry juice in a cocktail glass", CUSTOM_INGREDIENTS)!;
    expect(cocktail.glass).toBe("Cocktail glass");
    expect(cocktail.totalOz).toBe(3.5);
    expect(cocktail.pours.find((pour) => pour.id === "vodka")!.amount).toBe(1.5);
  });

  it("serves a coupe or a martini when the sentence asks for one", () => {
    const coupe = planDrink("gin and orange juice in a coupe glass", CUSTOM_INGREDIENTS)!;
    expect(coupe.glass).toBe("Coupe glass");
    expect(coupe.totalOz).toBe(6);

    const martini = planDrink("vodka and orange juice in a martini glass", CUSTOM_INGREDIENTS)!;
    expect(martini.glass).toBe("Martini glass");
    expect(martini.totalOz).toBe(6);
  });

  it("does not fill a glass of straight spirit", () => {
    const plan = planDrink("gin in a rocks glass", CUSTOM_INGREDIENTS)!;
    expect(plan.totalOz).toBe(1.5);
    expect(plan.glass).toBe("Cocktail glass");
  });

  it("reads the word cocktail as a drink, not a glass", () => {
    const plan = planDrink("gin and tonic cocktail", CUSTOM_INGREDIENTS)!;
    expect(plan.glass).toBe("Rocks glass");
  });

  it("builds a big glass jug of apple juice with light pineapple", () => {
    const plan = planDrink(
      "make a big jug of juice with apple juice and light pineapple",
      CUSTOM_INGREDIENTS,
    )!;
    expect(plan).not.toBeNull();
    expect(plan.glass).toBe("Glass jug");
    expect(plan.totalOz).toBe(196);
    const apple = plan.pours.find((pour) => pour.id === "apple-juice")!;
    const pineapple = plan.pours.find((pour) => pour.id === "pineapple-juice")!;
    expect(apple.amount).toBeGreaterThan(pineapple.amount * 3);
    expect(apple.amount + pineapple.amount).toBe(196);
  });

  it("asks again when the sentence names nothing", () => {
    expect(planDrink("", BAR)).toBeNull();
    expect(planDrink("what can i make?", BAR)).toBeNull();
  });
});

