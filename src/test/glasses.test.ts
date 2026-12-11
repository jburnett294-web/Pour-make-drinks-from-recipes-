import { expect, it } from "vitest";

import { fitPours } from "@/lib/drink-builder";
import { GLASSES, GLASS_OZ, glassStyleFor } from "@/lib/glasses";

it("gives every recipe glass name a standard shape", () => {
  expect(glassStyleFor("Rocks glass")).toBe("rocks");
  expect(glassStyleFor("Highball glass")).toBe("highball");
  expect(glassStyleFor("Tall glass")).toBe("highball");
  expect(glassStyleFor("Cocktail glass")).toBe("cocktail");
  expect(glassStyleFor("Coupe")).toBe("coupe");
  expect(glassStyleFor("Flute")).toBe("flute");
  expect(glassStyleFor("Wine glass")).toBe("wine");
  expect(glassStyleFor("Martini")).toBe("martini");
  expect(glassStyleFor("Mug")).toBe("mug");
  expect(glassStyleFor("Glass jug")).toBe("dispenser");
});

it("keeps the standard sizes for every glass", () => {
  expect(GLASS_OZ["Rocks glass"]).toBe(8);
  expect(GLASS_OZ["Highball glass"]).toBe(12);
  expect(GLASS_OZ["Coupe glass"]).toBe(6);
  expect(GLASS_OZ["Martini glass"]).toBe(6);
  expect(GLASS_OZ["Cocktail glass"]).toBe(3.5);
  expect(GLASS_OZ["Mug"]).toBe(12);
  expect(GLASS_OZ["Glass jug"]).toBe(196);
  // Every shape has a name, a size and a bowl to fill.
  for (const glass of GLASSES) {
    expect(glass.label.length).toBeGreaterThan(0);
    expect(glass.oz).toBeGreaterThan(0);
    expect(glass.floor).toBeGreaterThan(glass.rim);
    expect(glass.outline.length).toBeGreaterThan(0);
  }
});

it("fits a drink into a smaller glass, in half ounces", () => {
  const pours = [
    { id: "gin", label: "Gin", color: "#fff", category: "liquors", amount: 2, known: true },
    { id: "juice", label: "Lemon juice", color: "#fff", category: "juices", amount: 6, known: true },
  ];
  const fitted = fitPours(pours, 6);
  const total = fitted.reduce((sum, pour) => sum + pour.amount, 0);
  expect(total).toBe(6);
  expect(fitted[1]!.amount).toBeGreaterThanOrEqual(fitted[0]!.amount);
});
