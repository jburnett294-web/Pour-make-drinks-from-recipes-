import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

const openLab = () => {
  // Pour Plus is on: a spirit cannot go in the glass without it.
  localStorage.setItem("pourPlus", "1");
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
};

const serve = () => screen.getByRole("button", { name: /^Serve$/ }) as HTMLButtonElement;
const add = (label: string) => fireEvent.click(screen.getByRole("button", { name: label }));
const feedback = () => document.querySelector(".custom-feedback")?.textContent ?? "";
const fill = () => document.querySelector(".custom-fill")?.textContent;

it("serves a drink made of one ingredient", () => {
  openLab();
  expect(serve().disabled).toBe(true);

  fireEvent.click(screen.getByText("Liquors"));
  // A spirit starts at one and a half ounces; three pours make four and a half.
  for (let tap = 0; tap < 3; tap += 1) add("Add Bourbon");
  expect(fill()).toBe("4.5 / 8 oz capacity");
  expect(serve().disabled).toBe(false);
  fireEvent.click(serve());
  expect(feedback()).toContain("Rocks glass pour ready");
});

it("serves as soon as anything is poured, and ice does not count", () => {
  openLab();
  fireEvent.click(screen.getByText("Liquors"));
  add("Add Bourbon");
  expect(fill()).toBe("1.5 / 3.5 oz capacity");

  // Shaker ice is strained out, so half a cup still leaves the drink at one and a half ounces.
  fireEvent.click(document.querySelector('[data-ingredient-group="ice"] > summary')!);
  add("Add Crushed ice");
  expect(fill()).toBe("1.5 / 3.5 oz capacity");

  expect(serve().disabled).toBe(false);
  fireEvent.click(serve());
  expect(feedback()).toContain("Cocktail glass pour ready");
});

it("names the glass from the size of the drink", () => {
  openLab();
  fireEvent.click(screen.getByText("Liquors"));
  for (let tap = 0; tap < 7; tap += 1) add("Add Bourbon");
  expect(fill()).toBe("10.5 / 12 oz capacity");
  fireEvent.click(serve());
  expect(feedback()).toContain("Highball glass pour ready");
});
