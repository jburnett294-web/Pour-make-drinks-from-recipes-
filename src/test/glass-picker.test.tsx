import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { PourApp } from "@/components/pour/PourApp";

const openLab = () => {
  localStorage.setItem("pourPlus", "1");
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
  fireEvent.click(screen.getByText("Liquors"));
};

const fill = () => document.querySelector(".custom-fill")?.textContent ?? "";
const shape = () => document.querySelector(".custom-glass-wrap")?.getAttribute("data-glass");
const amount = (label: string) => (screen.getByLabelText(label) as HTMLInputElement).value;
const tap = () => fireEvent.click(screen.getByRole("button", { name: /^Change the glass\./ }));

it("moves to the next glass with one tap and scales the drink to it", () => {
  openLab();
  fireEvent.click(document.querySelector('.custom-splash[data-ingredient="gin"]')!);
  // One and a half ounces is a cocktail glass. The drink picks the glass until a person taps.
  expect(shape()).toBe("cocktail");
  expect(fill()).toBe("1.5 / 3.5 oz capacity");

  tap();
  expect(shape()).toBe("martini");
  expect(fill()).toBe("6 / 6 oz capacity");
  expect(amount("Amount of Gin in oz")).toBe("6");

  tap();
  expect(shape()).toBe("coupe");
  tap();
  expect(shape()).toBe("flute");
  tap();
  expect(shape()).toBe("wine");
  tap();
  expect(shape()).toBe("mug");
  expect(fill()).toBe("12 / 12 oz capacity");
  tap();
  expect(shape()).toBe("dispenser");
  expect(fill()).toBe("196 / 196 oz capacity");
  tap();
  expect(shape()).toBe("rocks");
  expect(fill()).toBe("8 / 8 oz capacity");
  expect(amount("Amount of Gin in oz")).toBe("8");

  tap();
  expect(shape()).toBe("highball");
  expect(fill()).toBe("12 / 12 oz capacity");
});

it("goes left and right from the glass name", () => {
  openLab();
  fireEvent.click(document.querySelector('.custom-splash[data-ingredient="gin"]')!);
  expect(shape()).toBe("cocktail");

  fireEvent.click(screen.getByRole("button", { name: "Next glass" }));
  expect(shape()).toBe("martini");

  fireEvent.click(screen.getByRole("button", { name: "Previous glass" }));
  expect(shape()).toBe("cocktail");

  fireEvent.click(screen.getByRole("button", { name: "Previous glass" }));
  expect(shape()).toBe("tall");
});

it("goes left and right from the sides of the glass", () => {
  openLab();
  fireEvent.click(document.querySelector('.custom-splash[data-ingredient="gin"]')!);
  expect(shape()).toBe("cocktail");

  fireEvent.click(screen.getByRole("button", { name: "Next glass from the right side" }));
  expect(shape()).toBe("martini");

  fireEvent.click(screen.getByRole("button", { name: "Previous glass from the left side" }));
  expect(shape()).toBe("cocktail");

  fireEvent.click(screen.getByRole("button", { name: "Previous glass from the left side" }));
  expect(shape()).toBe("tall");
});

it("picks any glass from the Mixology window and keeps the scaled drink", () => {
  openLab();
  fireEvent.click(document.querySelector('.custom-splash[data-ingredient="gin"]')!);
  expect(shape()).toBe("cocktail");

  fireEvent.click(screen.getByRole("button", { name: "Mixology" }));
  const choice = screen.getByRole("group", { name: "Choose a glass" });
  expect(choice.querySelectorAll("button")).toHaveLength(10);
  expect(choice.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')?.textContent).toBe(
    "Cocktail",
  );

  fireEvent.click(screen.getByRole("button", { name: "Martini" }));
  expect(shape()).toBe("martini");
  expect(fill()).toBe("6 / 6 oz capacity");

  // The playground behind the window shows the same choice.
  fireEvent.click(screen.getByRole("button", { name: "Close Mixology" }));
  expect(shape()).toBe("martini");
  expect(fill()).toBe("6 / 6 oz capacity");
});

it("scales every pour and shows the new amounts in each glass", () => {
  localStorage.setItem("pourPlus", "1");
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
  fireEvent.click(screen.getByText("Liquors"));
  fireEvent.click(screen.getByRole("button", { name: "Add Gin" }));
  fireEvent.click(screen.getByText("Juices"));
  fireEvent.click(screen.getByRole("button", { name: "Add Lime juice" }));
  // One and a half ounces of gin and two of lime fill a cocktail glass.
  expect(fill()).toBe("3.5 / 3.5 oz capacity");

  fireEvent.click(screen.getByRole("button", { name: "Mixology" }));
  fireEvent.click(screen.getByRole("button", { name: "Mug" }));
  // The same ratio, made bigger for a twelve-ounce mug.
  expect(fill()).toBe("12 / 12 oz capacity");
  expect(amount("Amount of Gin in oz")).toBe("5.15");
  expect(amount("Amount of Lime juice in oz")).toBe("6.85");

  fireEvent.click(screen.getByRole("button", { name: "Cocktail" }));
  // Back to the smaller glass, with the same ratio.
  expect(fill()).toBe("3.5 / 3.5 oz capacity");
  expect(amount("Amount of Gin in oz")).toBe("1.5");
  expect(amount("Amount of Lime juice in oz")).toBe("2");
});

it("scales the drink up and down when the glass changes", () => {
  openLab();
  // One gin pour, then set its amount to fill a rocks glass.
  fireEvent.click(document.querySelector('.custom-splash[data-ingredient="gin"]')!);
  fireEvent.click(screen.getByRole("button", { name: "Mixology" }));
  fireEvent.change(screen.getByLabelText("Amount of Gin in oz"), { target: { value: "8" } });
  expect(fill()).toBe("8 / 8 oz capacity");
  fireEvent.click(screen.getByRole("button", { name: "Close Mixology" }));

  // A bigger glass takes more of the same drink.
  tap();
  expect(shape()).toBe("highball");
  expect(fill()).toBe("12 / 12 oz capacity");

  // The everyday tall glass holds four ounces more again.
  tap();
  expect(shape()).toBe("tall");
  expect(fill()).toBe("16 / 16 oz capacity");

  // A smaller glass takes less.
  tap();
  expect(shape()).toBe("cocktail");
  expect(fill()).toBe("3.5 / 3.5 oz capacity");
});

it("fits a many-ingredient drink into the smallest glass", () => {
  openLab();
  // Eight pours make twelve ounces. The smallest glass holds three and a half.
  const splashes = Array.from(document.querySelectorAll<HTMLElement>(".custom-splash[data-ingredient]")).slice(0, 8);
  for (const splash of splashes) fireEvent.click(splash);
  expect(fill()).toBe("12 / 12 oz capacity");

  fireEvent.click(screen.getByRole("button", { name: "Mixology" }));
  fireEvent.click(screen.getByRole("button", { name: "Cocktail" }));
  expect(fill()).toBe("3.5 / 3.5 oz capacity");

  const amounts = Array.from(document.querySelectorAll<HTMLInputElement>(".custom-mix-stepper input")).map(
    (input) => Number(input.value),
  );
  expect(amounts).toHaveLength(8);
  expect(amounts.every((value) => value >= 0.05)).toBe(true);
  expect(amounts.reduce((sum, value) => sum + value, 0)).toBeCloseTo(3.5, 2);
});
