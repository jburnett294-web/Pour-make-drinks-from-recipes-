import { expect, it } from "vitest";

import { fitPours, scalePoursToTarget } from "@/lib/drink-builder";
import { GLASSES, GLASS_OZ, glassStyleFor } from "@/lib/glasses";

it("gives every recipe glass name a standard shape", () => {
  expect(glassStyleFor("Rocks glass")).toBe("rocks");
  expect(glassStyleFor("Highball glass")).toBe("highball");
  expect(glassStyleFor("Tall glass")).toBe("tall");
  expect(glassStyleFor("Cocktail glass")).toBe("cocktail");
  expect(glassStyleFor("Coupe")).toBe("coupe");
  expect(glassStyleFor("Flute")).toBe("flute");
  expect(glassStyleFor("Wine glass")).toBe("wine");
  expect(glassStyleFor("Martini")).toBe("martini");
  expect(glassStyleFor("Mug")).toBe("mug");
  expect(glassStyleFor("Jug")).toBe("dispenser");
});

it("keeps the standard sizes for every glass", () => {
  expect(GLASS_OZ["Rocks glass"]).toBe(8);
  expect(GLASS_OZ["Highball glass"]).toBe(12);
  expect(GLASS_OZ["Tall glass"]).toBe(16);
  expect(GLASS_OZ["Coupe glass"]).toBe(6);
  expect(GLASS_OZ["Martini glass"]).toBe(6);
  expect(GLASS_OZ["Cocktail glass"]).toBe(3.5);
  expect(GLASS_OZ["Mug"]).toBe(12);
  expect(GLASS_OZ["Jug"]).toBe(196);
  // Every shape has a name, a size and a bowl to fill.
  for (const glass of GLASSES) {
    expect(glass.label.length).toBeGreaterThan(0);
    expect(glass.oz).toBeGreaterThan(0);
    expect(glass.floor).toBeGreaterThan(glass.rim);
    expect(glass.outline.length).toBeGreaterThan(0);
  }
});

it("fits a drink into a smaller glass and keeps the ratio", () => {
  const pours = [
    { id: "gin", label: "Gin", color: "#fff", category: "liquors", amount: 2, known: true },
    { id: "juice", label: "Lemon juice", color: "#fff", category: "juices", amount: 6, known: true },
  ];
  const fitted = fitPours(pours, 6);
  const total = fitted.reduce((sum, pour) => sum + pour.amount, 0);
  expect(total).toBe(6);
  expect(fitted[0]!.amount).toBe(1.5);
  expect(fitted[1]!.amount).toBe(4.5);
});

it("fits many pours into a small glass without going over", () => {
  const pours = Array.from({ length: 12 }, (_, index) => ({
    id: `pour-${index}`,
    label: `Pour ${index + 1}`,
    color: "#fff",
    category: "juices",
    amount: 1,
    known: true,
  }));
  const fitted = scalePoursToTarget(pours, 3.5);
  const total = fitted.reduce((sum, pour) => sum + pour.amount, 0);
  expect(total).toBeCloseTo(3.5, 2);
  expect(fitted.every((pour) => pour.amount >= 0.05)).toBe(true);
});
