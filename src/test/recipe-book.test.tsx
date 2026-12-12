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

// The book opens on its honeycomb category menu. Tapping any category extends
// its drinks inline right below that category's row as a repeating 2-1 honeycomb.
describe("recipe book screen", () => {
  it("opens on the honeycomb category menu with all categories collapsed", () => {
    renderApp();
    expect(screen.getByRole("heading", { name: /recipes/i })).toBeTruthy();
    expect(document.querySelector(".all-drinks-inline")).toBeTruthy();
    expect(categories()).toBeTruthy();
    expect(document.querySelector(".all-drink-entry")).toBeNull();
    expect(document.querySelector(".book-expanded-panel")).toBeNull();
  });

  it("extends a category inline right below its row, keeping other categories visible", () => {
    const picked: string[] = [];
    renderApp({ onPick: (id) => picked.push(id) });

    // Expanding Sweet places its infinite honeycomb directly between Sweet's row and Sodas.
    fireEvent.click(within(categories()).getByRole("button", { name: "Sweet" }));
    const panel = document.querySelector(".book-expanded-panel") as HTMLElement;
    expect(panel).toBeTruthy();
    const above = panel.previousElementSibling as HTMLElement;
    const below = panel.nextElementSibling as HTMLElement;
    expect(above.className).toContain("all-drinks-bubbles");
    expect(within(above).getByRole("button", { name: "Sweet" }).getAttribute("aria-expanded")).toBe("true");
    expect(below.className).toContain("all-drinks-bubbles");
    expect(within(below).getByRole("button", { name: "Sodas" })).toBeTruthy();
    expect(panel.querySelectorAll(".all-drink-entry")).toHaveLength(10);

    // Expanding a pair item (All drinks) inserts the panel below that pair and before Sweet.
    openAllDrinks();
    const allPanel = document.querySelector(".book-expanded-panel") as HTMLElement;
    expect(allPanel.querySelectorAll(".all-drink-entry")).toHaveLength(40);
    const pairAbove = allPanel.previousElementSibling as HTMLElement;
    const thirdBelow = allPanel.nextElementSibling as HTMLElement;
    expect(within(pairAbove).getByRole("button", { name: "All drinks" })).toBeTruthy();
    expect(within(pairAbove).getByRole("button", { name: "Healthy" })).toBeTruthy();
    expect(within(thirdBelow).getByRole("button", { name: "Sweet" })).toBeTruthy();

    fireEvent.click(within(allPanel).getByRole("button", { name: /^Dirty Cherry Cola/ }));
    expect(picked).toEqual(["dirtycherrycola"]);
  });

  it("returns to the expanded category inline when backing out of a drink", () => {
    render(<StatefulApp />);
    openAllDrinks();
    const panel = document.querySelector(".book-expanded-panel") as HTMLElement;
    fireEvent.click(within(panel).getByRole("button", { name: /^Dirty Classic Cola/ }));
    expect(document.querySelector(".pour.drink-open")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Back to the recipes" }));
    expect(document.querySelector(".book-expanded-panel")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  });

  it("goes back to the playground from the rail button", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
    expect(screen.getByRole("heading", { name: /build a custom drink/i })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /recipes/i })).toBeNull();
  });

  it("toggles an extended category closed when tapped again or collapsed", async () => {
    renderApp();
    openAllDrinks();
    expect(screen.getByRole("heading", { name: "All drinks" })).toBeTruthy();
    expect(screen.getByRole("searchbox", { name: "Search drinks by name" })).toBeTruthy();
    expect(document.querySelectorAll(".all-drink-entry")).toHaveLength(40);

    // Tapping the active category bubble again gathers and collapses its drinks inline.
    openAllDrinks();
    expect(document.querySelector(".all-drink-recipes")?.classList.contains("gathering")).toBe(true);
    await waitFor(() => expect(document.querySelector(".book-expanded-panel")).toBeNull());
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
    expect(document.querySelector(".all-drink-entry")).toBeNull();
  });

  it("moves focus back to the category bubble when collapsed via toggle with no close button", async () => {
    renderApp();
    const chip = within(categories()).getByRole("button", { name: "All drinks" });
    fireEvent.click(chip);
    expect(screen.queryByRole("button", { name: /^Collapse / })).toBeNull();
    fireEvent.click(chip);
    await waitFor(
      () => expect(document.activeElement).toBe(within(categories()).getByRole("button", { name: "All drinks" })),
      { timeout: 3000 },
    );
  });

  it("collapses the expanded category when the browser goes back", async () => {
    renderApp();
    openAllDrinks();
    fireEvent(window, new PopStateEvent("popstate"));
    await waitFor(() => expect(document.querySelector(".book-expanded-panel")).toBeNull());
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

  it("opens a recipe from its expanded category honeycomb", () => {
    const picked: string[] = [];
    renderApp({ onPick: (id) => picked.push(id) });
    openAllDrinks();
    const list = document.querySelector(".all-drink-recipes") as HTMLElement;
    fireEvent.click(within(list).getByRole("button", { name: /^Dirty Cherry Cola/ }));
    expect(picked).toEqual(["dirtycherrycola"]);
  });
});
