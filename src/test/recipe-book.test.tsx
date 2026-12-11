import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PourApp } from "@/components/pour/PourApp";

// The dock only grows the bubbles while their box scrolls. These tests give the
// box a size, since the test page has no layout.
const savedHeights = {
  scrollHeight: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight"),
  clientHeight: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight"),
};
afterEach(() => {
  for (const key of ["scrollHeight", "clientHeight"] as const) {
    const saved = savedHeights[key];
    if (saved) Object.defineProperty(HTMLElement.prototype, key, saved);
    else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[key];
  }
});

function renderApp(overrides: { onPick?: (id: string) => void; onFilter?: (id: string) => void } = {}) {
  return render(
    <PourApp
      drinkId=""
      filter="all"
      onPick={overrides.onPick ?? (() => {})}
      onHome={() => {}}
      onFilter={overrides.onFilter ?? (() => {})}
    />,
  );
}

// The recipe book is the playground's own screen now: it shows in the playground's
// window, starts on the home page, and the rail's round button returns to the playground.
describe("recipe book screen", () => {
  it("opens in the playground window on the home page", () => {
    renderApp();
    expect(screen.getByRole("heading", { name: /recipes/i })).toBeTruthy();
    expect(document.querySelector(".all-drinks-inline")).toBeTruthy();
    expect(document.querySelector(".all-drinks-screen")).toBeNull();
  });

  it("goes back to the playground from the rail button", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
    expect(screen.getByRole("heading", { name: /build a custom drink/i })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /recipes/i })).toBeNull();
  });

  it("keeps the dock on after a trip to the playground", () => {
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", { configurable: true, get: () => 600 });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => 300 });
    renderApp();
    const first = document.querySelector(".all-drinks-bubbles") as HTMLElement;
    expect(first.classList.contains("has-overflow")).toBe(true);
    expect((first.querySelector(".category-chip-wrap") as HTMLElement).style.getPropertyValue("--lens")).not.toBe("");

    fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
    const rail = document.querySelector(".side") as HTMLElement;
    fireEvent.click(within(rail).getByRole("button", { name: "All drinks" }));

    const back = document.querySelector(".all-drinks-bubbles") as HTMLElement;
    expect(back.classList.contains("has-overflow")).toBe(true);
    expect((back.querySelector(".category-chip-wrap") as HTMLElement).style.getPropertyValue("--lens")).not.toBe("");
  });

  it("keeps the add-a-category box outside the bubble scroller", () => {
    renderApp();
    const bubbles = document.querySelector(".all-drinks-bubbles");
    expect(bubbles).toBeTruthy();
    expect(bubbles?.querySelector(".category-new")).toBeNull();
    expect(document.querySelector(".all-drinks-filters > .category-new")).toBeTruthy();
  });

  it("opens a recipe from the book", () => {
    const picked: string[] = [];
    renderApp({ onPick: (id) => picked.push(id) });
    fireEvent.click(screen.getByRole("button", { name: "Dirty Cherry Cola" }));
    expect(picked).toEqual(["dirtycherrycola"]);
  });
});
