import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { PourApp } from "@/components/pour/PourApp";

// The app keeps the open drink in the address, so the back arrow needs a real state.
function StatefulApp() {
  const [drink, setDrink] = useState("");
  return (
    <PourApp drinkId={drink} filter="all" onPick={setDrink} onHome={() => setDrink("")} onFilter={() => {}} />
  );
}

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
  it("opens on the honeycomb category menu, with the drink list in the page", () => {
    renderApp();
    expect(screen.getByRole("heading", { name: /recipes/i })).toBeTruthy();
    expect(document.querySelector(".all-drinks-inline")).toBeTruthy();
    expect(categories()).toBeTruthy();
    // The category screen's cards are not here; the side menu's list is.
    expect(document.querySelector(".all-drink-entry")).toBeNull();
    expect(document.querySelector(".book-list-menu")).toBeTruthy();
  });

  it("puts the drink list between Sweet and Sodas, and opens a drink from it", () => {
    const picked: string[] = [];
    renderApp({ onPick: (id) => picked.push(id) });
    const list = document.querySelector(".book-list-menu") as HTMLElement;
    const above = list.previousElementSibling as HTMLElement;
    const below = list.nextElementSibling as HTMLElement;
    expect(above.className).toContain("all-drinks-bubbles");
    expect(within(above).getByRole("button", { name: "Sweet" })).toBeTruthy();
    expect(below.className).toContain("all-drinks-bubbles");
    expect(within(below).getByRole("button", { name: "Sodas" })).toBeTruthy();
    // Every drink in the book is in the list, and a tap opens it.
    expect(within(list).getAllByRole("button")).toHaveLength(40);
    fireEvent.click(within(list).getByRole("button", { name: "Dirty Cherry Cola" }));
    expect(picked).toEqual(["dirtycherrycola"]);
  });

  it("goes back to the menu from a drink opened in the page list", () => {
    render(<StatefulApp />);
    const list = document.querySelector(".book-list-menu") as HTMLElement;
    fireEvent.click(within(list).getByRole("button", { name: "Dirty Classic Cola" }));
    expect(document.querySelector(".pour.drink-open")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Back to the recipes" }));
    // The menu is where the drink came from, so the list is still in the page.
    expect(document.querySelector(".book-list-menu")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  });

  it("goes back to the playground from the rail button", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
    expect(screen.getByRole("heading", { name: /build a custom drink/i })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /recipes/i })).toBeNull();
  });

  it("opens one category's drinks under its bubble, then returns to the menu", async () => {
    renderApp();
    openAllDrinks();
    expect(screen.getByRole("heading", { name: "All drinks" })).toBeTruthy();
    expect(screen.getByRole("searchbox", { name: "Search drinks by name" })).toBeTruthy();
    expect(document.querySelectorAll(".all-drink-entry")).toHaveLength(40);

    // The back button is the only way back to the honeycomb. The drinks gather
    // into the category bubble first, so the menu returns one beat later.
    fireEvent.click(screen.getByRole("button", { name: "Recipes" }));
    expect(document.querySelector(".all-drink-recipes")?.classList.contains("gathering")).toBe(true);
    await waitFor(() => expect(categories()).toBeTruthy());
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
    expect(document.querySelector(".all-drink-entry")).toBeNull();
  });

  it("moves focus into a category screen and back to its bubble", async () => {
    renderApp();
    const chip = within(categories()).getByRole("button", { name: "All drinks" });
    fireEvent.click(chip);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Recipes" }));
    fireEvent.click(screen.getByRole("button", { name: "Recipes" }));
    await waitFor(() =>
      expect(document.activeElement).toBe(within(categories()).getByRole("button", { name: "All drinks" })),
    );
  });

  it("closes the category screen when the browser goes back", async () => {
    renderApp();
    openAllDrinks();
    fireEvent(window, new PopStateEvent("popstate"));
    await waitFor(() => expect(categories()).toBeTruthy());
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  });

  it("adds the Purchased category only after the first community drink is bought", () => {
    localStorage.removeItem("pourOwned");
    const first = renderApp();
    expect(within(categories()).queryByRole("button", { name: "Purchased" })).toBeNull();
    first.unmount();

    // Limeade is a community drink, bought in this browser.
    localStorage.setItem("pourOwned", JSON.stringify(["aloeveralimeade7"]));
    renderApp();
    fireEvent.click(within(categories()).getByRole("button", { name: "Purchased" }));

    // The bought drink sits in the book, and it cannot be taken out.
    expect(screen.getByRole("heading", { name: "Purchased" })).toBeTruthy();
    expect(document.querySelectorAll(".all-drink-entry")).toHaveLength(1);
    const row = document.querySelector(".all-drink-entry") as HTMLElement;
    expect(within(row).getByRole("button", { name: /^Limeade/ })).toBeTruthy();
    expect(within(row).queryByRole("button", { name: /^Remove / })).toBeNull();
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
