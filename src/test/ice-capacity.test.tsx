import { fireEvent, render, screen, within } from "@testing-library/react";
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
const iceChip = (label: string) =>
  within(screen.getByRole("group", { name: "How much each tap adds in Ice" })).getByRole("button", { name: label });

it("keeps shaker ice out of the glass, because a shaken drink is strained", () => {
  openLab();
  expect(fill()).toBe("0 / 3.5 oz capacity");

  fireEvent.click(iceChip("+1 cup"));
  fireEvent.click(screen.getByRole("button", { name: /Add 1 cup of Crushed ice/ }));
  expect(fill()).toBe("0 / 3.5 oz capacity");

  fireEvent.click(iceChip("+½ cup"));
  fireEvent.click(screen.getByRole("button", { name: /Add ½ cup of Cubed ice/ }));
  expect(fill()).toBe("0 / 3.5 oz capacity");
});

it("fills the glass with ice once the drink is stirred, because the ice stays in", () => {
  openLab();
  // Six ounces of juice fills a rocks glass, so the drink can be stirred.
  const juice = () => {
    const list = document.querySelectorAll<HTMLButtonElement>(".custom-splash-group .custom-splash");
    return list;
  };
  fireEvent.click(screen.getByText("Juices"));
  fireEvent.click(within(screen.getByRole("group", { name: "How much each tap adds in Juices" }))
    .getByRole("button", { name: "+2 oz" }));
  for (let tap = 0; tap < 3; tap += 1) fireEvent.click(juice()[0]!);
  expect(fill()).toBe("6 / 8 oz capacity");

  fireEvent.click(document.querySelector('[data-ingredient-group="ice"] > summary')!);
  fireEvent.click(iceChip("+1 cup"));
  fireEvent.click(screen.getByRole("button", { name: /Add 1 cup of Crushed ice/ }));
  // Still shaken, so the ice adds nothing yet.
  expect(fill()).toBe("6 / 8 oz capacity");

  // Stir it: the ice stays in the glass, so a cup adds eight ounces.
  fireEvent.click(screen.getByRole("button", { name: /^Stir$/ }));
  expect(fill()).toBe("14 / 12 oz capacity");
});
