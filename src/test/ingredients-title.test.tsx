import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

it("puts the ingredient sub-dropdowns inside a top-level Ingredients dropdown", () => {
  render(
    <PourApp
      drinkId="__playground"
      filter="all"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));

  const labels = Array.from(document.querySelectorAll(".custom-controls .custom-name-label")).map(
    (label) => label.textContent,
  );
  expect(labels).toEqual(["Name your drink", "Tell me what you have"]);

  const dropdown = document.querySelector<HTMLDetailsElement>(".custom-ingredients-dropdown");
  expect(dropdown).toBeTruthy();
  expect(dropdown?.open).toBe(false);

  const summary = screen.getByText("Ingredients").closest("summary");
  expect(summary?.parentElement).toBe(dropdown);
  // The search sits between the header and the list, out of the scroll area.
  expect(summary?.nextElementSibling?.className).toContain("custom-ingredient-search-row");
  const list = summary?.nextElementSibling?.nextElementSibling;
  expect(list?.className).toContain("custom-splashes");
  expect(screen.getByRole("group", { name: "Ingredients" })).toBe(list);

  fireEvent.click(summary!);
  expect(dropdown?.open).toBe(true);

  // Clicking inside the dropdown keeps it open.
  fireEvent.click(screen.getByText("Juices"));
  expect(dropdown?.open).toBe(true);

  // Clicking blank space outside the dropdown minimizes it.
  fireEvent.click(document.querySelector(".custom-heading")!);
  expect(dropdown?.open).toBe(false);

  // Re-opening and tapping background via pointerdown also minimizes it.
  fireEvent.click(summary!);
  expect(dropdown?.open).toBe(true);
  fireEvent.pointerDown(document.body);
  expect(dropdown?.open).toBe(false);
});
