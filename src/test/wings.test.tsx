import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { PourApp } from "@/components/pour/PourApp";

const openLab = () => {
  localStorage.setItem("pourPlus", "1");
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
  fireEvent.click(screen.getByText("Liquors"));
};

// The bar list holds the button once, but the search list can hold it again.
const add = (id: string) => fireEvent.click(document.querySelector(`.custom-splash[data-ingredient="${id}"]`)!);

it("starts the lowest pour on the right and alternates sides", () => {
  openLab();
  add("bourbon");
  add("gin");
  add("tequila");

  const wings = [...document.querySelectorAll(".custom-wing")];
  expect(wings).toHaveLength(3);
  // The bottom pour points right, the next left, the next right again.
  expect(wings.map((wing) => wing.classList.contains("left"))).toEqual([false, true, false]);

  // Each name has a round mark in its own colour, on its own side.
  const dots = [...document.querySelectorAll<HTMLElement>(".custom-wing-dot")];
  expect(dots).toHaveLength(3);
  expect(dots.every((dot) => dot.style.background.length > 0)).toBe(true);
  expect(document.querySelectorAll(".custom-wing-name")).toHaveLength(3);
  // A thin leader starts at each label and points back to its band.
  const leaders = [...document.querySelectorAll(".custom-wing-lines line")];
  expect(leaders).toHaveLength(3);
  expect(leaders.map((line) => Number(line.getAttribute("x1")) > 0)).toEqual([true, false, true]);
  expect(leaders.every((line) => line.getAttribute("stroke")?.length)).toBe(true);
});

it("keeps every measurement in a drink with many pours", () => {
  openLab();
  for (const id of ["bourbon", "gin", "tequila", "brandy", "cognac", "cachaca"]) add(id);

  expect(document.querySelectorAll(".custom-wing")).toHaveLength(6);
  // Each ingredient keeps its amount beside the name.
  expect(document.querySelectorAll(".custom-wing b")).toHaveLength(6);
  expect(document.querySelectorAll(".custom-wing-name")).toHaveLength(6);
  const wings = [...document.querySelectorAll(".custom-wing")];
  // The lowest pour is right, and the sides alternate from there.
  expect(wings.map((wing) => wing.classList.contains("left"))).toEqual([
    false,
    true,
    false,
    true,
    false,
    true,
  ]);
});
