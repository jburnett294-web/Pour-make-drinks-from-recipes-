import { fireEvent, render, screen, within } from "@testing-library/react";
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
const tap = () => fireEvent.click(screen.getByRole("button", { name: /^Change the glass\./ }));

it("moves to the next glass with one tap, and shows no menu", () => {
  openLab();
  fireEvent.click(document.querySelector('.custom-splash[data-ingredient="gin"]')!);
  // Half an ounce is a cocktail glass. The drink picks the glass until a person taps.
  expect(shape()).toBe("cocktail");
  expect(fill()).toBe("0.5 / 3.5 oz capacity");
  expect(screen.queryByRole("group", { name: "Choose a glass" })).toBeNull();

  tap();
  expect(shape()).toBe("martini");
  expect(fill()).toBe("0.5 / 6 oz capacity");

  tap();
  expect(shape()).toBe("coupe");
  tap();
  expect(shape()).toBe("flute");
  tap();
  expect(shape()).toBe("wine");
  tap();
  expect(shape()).toBe("mug");
  expect(fill()).toBe("0.5 / 12 oz capacity");
  tap();
  expect(shape()).toBe("dispenser");
  expect(fill()).toBe("0.5 / 196 oz capacity");

  // The list wraps around to the first glass.
  tap();
  expect(shape()).toBe("rocks");
  expect(fill()).toBe("0.5 / 8 oz capacity");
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
  expect(shape()).toBe("highball");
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
  expect(shape()).toBe("highball");
});

it("changes the glass from the Pour Solo window and keeps it on the playground", () => {
  openLab();
  fireEvent.click(document.querySelector('.custom-splash[data-ingredient="gin"]')!);
  expect(shape()).toBe("cocktail");

  fireEvent.click(screen.getByRole("button", { name: "Pour Solo" }));
  // The card says how to change the glass.
  expect(screen.getByText("Tap to change the glass")).toBeTruthy();
  // No arrow buttons: the glass card is the control.
  expect(screen.queryByRole("button", { name: "Next glass in Pour Solo" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Previous glass in Pour Solo" })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: /Change the glass in Pour Solo/ }));
  expect(shape()).toBe("martini");

  // The playground behind the window shows the same choice.
  fireEvent.click(screen.getByRole("button", { name: "Close Pour Solo" }));
  expect(shape()).toBe("martini");
  expect(fill()).toBe("0.5 / 6 oz capacity");
});

it("fits the pours into a glass smaller than the drink", () => {
  openLab();
  fireEvent.click(
    within(screen.getByRole("group", { name: "How much each tap adds in Liquors" })).getByRole("button", { name: "+2 oz" }),
  );
  for (let tapCount = 0; tapCount < 4; tapCount += 1) {
    fireEvent.click(document.querySelector('.custom-splash[data-ingredient="gin"]')!);
  }
  expect(fill()).toBe("8 / 8 oz capacity");

  // The highball is bigger, so the pours stay as they are.
  tap();
  expect(shape()).toBe("highball");
  expect(fill()).toBe("8 / 12 oz capacity");

  // The cocktail glass holds three and a half ounces, so the pours are fitted to it.
  tap();
  expect(shape()).toBe("cocktail");
  expect(fill()).toBe("3.5 / 3.5 oz capacity");
});
