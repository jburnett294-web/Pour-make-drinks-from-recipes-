import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

it("keeps the wines and vermouths with the other alcohol", () => {
  render(
    <PourApp
      drinkId="__playground"
      filter="all"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /Back to the Pour Playground/ }));

  const groups = Array.from(
    document.querySelectorAll(".custom-splashes > .custom-ingredient-group"),
  ).map((group) => group.querySelector("summary")?.textContent?.trim() ?? "");
  const at = (label: string) => groups.indexOf(label);

  // Up with the spirits: after Liqueurs, and well above the soft ingredients.
  expect(groups).toContain("Wines & vermouths");
  expect(at("Wines & vermouths")).toBeGreaterThan(at("Liqueurs"));
  expect(at("Wines & vermouths")).toBeLessThan(at("Juices"));
  expect(at("Wines & vermouths")).toBeLessThan(at("Syrups & sweeteners"));
  // Non-liquid ingredients and garnishes sit at the bottom after liquids.
  for (const liquid of [
    "Liquors",
    "Liqueurs",
    "Wines & vermouths",
    "Bitters",
    "Juices",
    "Mixers",
    "Syrups & sweeteners",
    "Other essentials",
  ]) {
    for (const nonLiquid of ["Herbs", "Seasonings", "Ice", "Garnishes"]) {
      expect(at(nonLiquid)).toBeGreaterThan(at(liquid));
    }
  }
  // Listed once only.
  expect(groups.filter((label) => label === "Wines & vermouths")).toHaveLength(1);
});
