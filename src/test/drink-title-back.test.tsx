import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";

import { PourApp } from "@/components/pour/PourApp";

// The book and the drink share one address, so this harness moves between them the
// same way the real page does: picking a drink names it, and going home drops it.
function Harness() {
  const [state, setState] = useState({ drink: "", filter: "juices" });
  return (
    <PourApp
      drinkId={state.drink}
      filter={state.filter}
      onPick={(id) => setState((current) => ({ ...current, drink: id }))}
      onHome={() => setState((current) => ({ ...current, drink: "" }))}
      onFilter={(filter) => setState((current) => ({ ...current, filter }))}
    />
  );
}

const rail = () => document.querySelector("#side") as HTMLElement;

// Opens the book on Juices and picks the Orange Sunrise Juice from its row.
const openOrangeJuice = () => {
  render(<Harness />);
  fireEvent.click(
    within(screen.getByRole("group", { name: "Drink categories" })).getByRole("button", { name: "Juices" }),
  );
  const row = document.querySelector('[data-recipe-id="juiceorange"]') as HTMLElement;
  fireEvent.click(row.querySelector("button.community-recipe") as HTMLButtonElement);
};

beforeEach(() => {
  const kept = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, String(value)),
      removeItem: (key: string) => void kept.delete(key),
      clear: () => kept.clear(),
      key: (index: number) => Array.from(kept.keys())[index] ?? null,
      get length() {
        return kept.size;
      },
    },
  });
});

it("shows the drink's name inside the glass panel", () => {
  openOrangeJuice();

  // The name heads the stage beside the glass, above the amount left to add.
  const stage = document.querySelector(".stage") as HTMLElement;
  const title = within(stage).getByRole("heading", { name: "Orange Sunrise Juice" });
  expect(title.classList.contains("stage-title")).toBe(true);
  expect(title.textContent).toBe("Orange Sunrise Juice");
  expect(title.nextElementSibling?.className).toBe("status");

  // The book is gone: this is the drink screen, not a title on the list.
  expect(screen.queryByRole("heading", { name: "Recipes" })).toBeNull();
});

it("turns the rail's recipes icon into a back arrow while a drink is open", () => {
  openOrangeJuice();

  const back = within(rail()).getByRole("button", { name: "Back to the recipes" });
  // An arrow in the recipes chip's place: a shaft and a head, not the book.
  const paths = Array.from(back.querySelectorAll("svg path"));
  expect(paths).toHaveLength(2);
  expect(paths.map((path) => path.getAttribute("d"))).toEqual(["M19 12H5", "m11 18-6-6 6-6"]);
  expect(within(rail()).queryByRole("button", { name: "All drinks" })).toBeNull();
});

it("takes the arrow back to the book, at the drink that was open", () => {
  // The browser has no layout here, so record where the book asks to scroll.
  const scrolled: Element[] = [];
  Object.defineProperty(Element.prototype, "scrollIntoView", {
    configurable: true,
    writable: true,
    value: function (this: Element) {
      scrolled.push(this);
    },
  });
  const raf = window.requestAnimationFrame;
  // One frame is enough: run it at once, so the book scrolls in the same beat.
  window.requestAnimationFrame = ((callback: FrameRequestCallback) => {
    callback(0);
    return 1;
  }) as typeof window.requestAnimationFrame;

  openOrangeJuice();
  fireEvent.click(within(rail()).getByRole("button", { name: "Back to the recipes" }));

  // The book is back with Juices expanded inline under its bubble.
  expect(screen.getByRole("heading", { name: "Juices" })).toBeTruthy();
  expect(
    within(screen.getByRole("group", { name: "Drink categories" }))
      .getByRole("button", { name: "Juices" })
      .getAttribute("aria-expanded"),
  ).toBe("true");
  // The drink that was open is listed there, still kept rather than removable.
  const row = document.querySelector('[data-recipe-id="juiceorange"]') as HTMLElement;
  expect(row.textContent).toContain("Orange Sunrise Juice");
  expect(row.querySelector(".drink-kept")).toBeTruthy();
  // And the book opened on it, ready to read the list around it.
  expect(scrolled).toContain(row);

  window.requestAnimationFrame = raf;
});
