import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

const openLab = () => {
  // Pour Plus is on: a spirit cannot go in the glass without it.
  localStorage.setItem("pourPlus", "1");
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: /Back to the Pour Playground/ }));
};

const serve = () => screen.getByRole("button", { name: /^Serve$/ }) as HTMLButtonElement;
const add = (label: RegExp) => fireEvent.click(screen.getByRole("button", { name: label }));
// The amount chips live inside the list they belong to.
const amountChip = (group: string, label: string) =>
  within(screen.getByRole("group", { name: `How much each tap adds in ${group}` })).getByRole("button", { name: label });
const feedback = () => document.querySelector(".custom-feedback")?.textContent ?? "";
const fill = () => document.querySelector(".custom-fill")?.textContent;

it("serves a drink made of one ingredient", () => {
  openLab();
  expect(serve().disabled).toBe(true);

  fireEvent.click(screen.getByText("Liquors"));
  fireEvent.click(amountChip("Liquors", "+2 oz"));
  for (let tap = 0; tap < 3; tap += 1) add(/Add 2 oz of Bourbon/);
  expect(fill()).toBe("6 / 18 oz capacity");
  expect(serve().disabled).toBe(false);
  fireEvent.click(serve());
  expect(feedback()).toContain("Rocks glass pour ready");
});

it("serves as soon as anything is poured, and ice does not count", () => {
  openLab();
  fireEvent.click(screen.getByText("Liquors"));
  fireEvent.click(amountChip("Liquors", "+0.5 oz"));
  add(/Add 0.5 oz of Bourbon/);
  expect(fill()).toBe("0.5 / 18 oz capacity");

  // Shaker ice is strained out, so half a cup still leaves the drink at half an ounce.
  fireEvent.click(screen.getByText("Ice"));
  add(/Add \S+ cup of Crushed ice/);
  expect(fill()).toBe("0.5 / 18 oz capacity");

  expect(serve().disabled).toBe(false);
  fireEvent.click(serve());
  expect(feedback()).toContain("Cocktail glass pour ready");
});

it("names the glass from the size of the drink", () => {
  openLab();
  fireEvent.click(screen.getByText("Liquors"));
  fireEvent.click(amountChip("Liquors", "+2 oz"));
  for (let tap = 0; tap < 5; tap += 1) add(/Add 2 oz of Bourbon/);
  expect(fill()).toBe("10 / 18 oz capacity");
  fireEvent.click(serve());
  expect(feedback()).toContain("Highball glass pour ready");
});
