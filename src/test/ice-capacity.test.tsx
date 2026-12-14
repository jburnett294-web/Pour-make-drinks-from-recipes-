import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

const openLab = () => {
  // Pour Plus is on: a spirit cannot go in the glass without it.
  localStorage.setItem("pourPlus", "1");
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
  fireEvent.click(document.querySelector('[data-ingredient-group="ice"] > summary')!);
};

const fill = () => document.querySelector(".custom-fill")?.textContent ?? "";
const add = (label: string) => fireEvent.click(screen.getByRole("button", { name: label }));

it("keeps shaker ice out of the glass, because a shaken drink is strained", () => {
  openLab();
  expect(fill()).toBe("0 / 3.5 oz capacity");

  add("Add Crushed ice");
  expect(fill()).toBe("0 / 3.5 oz capacity");

  add("Add Cubed ice");
  expect(fill()).toBe("0 / 3.5 oz capacity");
});

it("fills the glass with ice once the drink is stirred, because the ice stays in", () => {
  openLab();
  fireEvent.click(screen.getByText("Juices"));
  // Three two-ounce juices fill a rocks glass.
  for (let tap = 0; tap < 3; tap += 1) add("Add Apple juice");
  expect(fill()).toBe("6 / 8 oz capacity");

  add("Add Crushed ice");
  // Still shaken, so the ice adds nothing yet.
  expect(fill()).toBe("6 / 8 oz capacity");

  // Stir it: the ice stays in the glass, so half a cup adds four ounces.
  fireEvent.click(screen.getByRole("button", { name: /^Stir$/ }));
  expect(fill()).toBe("10 / 12 oz capacity");
});
