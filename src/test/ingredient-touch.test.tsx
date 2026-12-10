import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { PourApp } from "@/components/pour/PourApp";

// A finger drag that reaches the top or the bottom of the ingredient list must not
// carry on into the page behind it. overscroll-behavior does this on new browsers;
// the list's own touch guard does it on the rest.

const openList = () => {
  localStorage.setItem("pourPlus", "1");
  render(
    <PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
  const dropdown = document.querySelector<HTMLDetailsElement>(".custom-ingredients-dropdown")!;
  if (!dropdown.open) fireEvent.click(dropdown.querySelector<HTMLElement>("summary")!);
  return document.querySelector<HTMLElement>(".custom-splashes")!;
};

// jsdom has no layout, so the list is given a size and a place by hand.
const place = (list: HTMLElement, scrollTop: number) => {
  Object.defineProperty(list, "scrollHeight", { configurable: true, value: 400 });
  Object.defineProperty(list, "clientHeight", { configurable: true, value: 200 });
  list.scrollTop = scrollTop;
};

const touch = (type: string, y: number) => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, "touches", { value: [{ clientY: y }] });
  return event;
};

const drag = (list: HTMLElement, from: number, to: number) => {
  list.dispatchEvent(touch("touchstart", from));
  const move = touch("touchmove", to);
  list.dispatchEvent(move);
  return move.defaultPrevented;
};

it("holds the page still when a drag pulls past the top of the list", () => {
  const list = openList();
  place(list, 0);
  expect(drag(list, 100, 160)).toBe(true);
});

it("holds the page still when a drag pushes past the end of the list", () => {
  const list = openList();
  place(list, 200);
  expect(drag(list, 100, 40)).toBe(true);
});

it("leaves a drag inside the list to the list", () => {
  const list = openList();
  place(list, 100);
  expect(drag(list, 100, 160)).toBe(false);
  expect(drag(list, 100, 40)).toBe(false);
});
