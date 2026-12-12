import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PourApp } from "@/components/pour/PourApp";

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

const categories = () => screen.getByRole("group", { name: "Drink categories" });
const openAllDrinks = () => fireEvent.click(within(categories()).getByRole("button", { name: "All drinks" }));

// The book opens on its honeycomb category menu. A category opens a drinks screen
// under its own bubble, so the list never sits inside the honeycomb.
describe("recipe book screen", () => {
  it("opens on the honeycomb category menu, with no drinks list", () => {
    renderApp();
    expect(screen.getByRole("heading", { name: /recipes/i })).toBeTruthy();
    expect(document.querySelector(".all-drinks-inline")).toBeTruthy();
    expect(categories()).toBeTruthy();
    expect(document.querySelector(".all-drink-entry")).toBeNull();
  });

  it("goes back to the playground from the rail button", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
    expect(screen.getByRole("heading", { name: /build a custom drink/i })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /recipes/i })).toBeNull();
  });

  it("opens one category's drinks under its bubble, then returns to the menu", () => {
    renderApp();
    openAllDrinks();
    expect(screen.getByRole("heading", { name: "All drinks" })).toBeTruthy();
    expect(screen.getByRole("searchbox", { name: "Search drinks by name" })).toBeTruthy();
    expect(document.querySelectorAll(".all-drink-entry")).toHaveLength(40);

    // The back button is the only way back to the honeycomb.
    fireEvent.click(screen.getByRole("button", { name: "Recipes" }));
    expect(categories()).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
    expect(document.querySelector(".all-drink-entry")).toBeNull();
  });

  it("moves focus into a category screen and back to its bubble", () => {
    renderApp();
    const chip = within(categories()).getByRole("button", { name: "All drinks" });
    fireEvent.click(chip);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Recipes" }));
    fireEvent.click(screen.getByRole("button", { name: "Recipes" }));
    expect(document.activeElement).toBe(within(categories()).getByRole("button", { name: "All drinks" }));
  });

  it("closes the category screen when the browser goes back", () => {
    renderApp();
    openAllDrinks();
    fireEvent(window, new PopStateEvent("popstate"));
    expect(categories()).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  });

  it("keeps the add-a-category box under the honeycomb", () => {
    renderApp();
    expect(document.querySelector(".all-drinks-filters > .category-new")).toBeTruthy();
    expect(document.querySelector(".all-drinks-bubbles .category-new")).toBeNull();
  });

  it("opens a recipe from its category screen", () => {
    const picked: string[] = [];
    renderApp({ onPick: (id) => picked.push(id) });
    openAllDrinks();
    const list = document.querySelector(".all-drink-recipes") as HTMLElement;
    fireEvent.click(within(list).getByRole("button", { name: /^Dirty Cherry Cola/ }));
    expect(picked).toEqual(["dirtycherrycola"]);
  });
});
