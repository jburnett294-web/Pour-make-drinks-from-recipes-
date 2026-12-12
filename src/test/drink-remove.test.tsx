import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

const seedSavedDrink = () => {
  const drink = {
    id: "testfizz1",
    name: "Test Fizz",
    ingredients: [{ id: "lime", label: "Lime juice", color: "#ccc", ounces: 2, amount: 2, unit: "oz" }],
    totalOz: 2,
    glass: "Highball · 12 oz",
    method: "shake",
  };
  localStorage.setItem("pourPersonalMade", JSON.stringify([drink]));
  return drink;
};

const renderBook = () =>
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
const categories = () => screen.getByRole("group", { name: "Drink categories" });
const openCategory = (name: string) =>
  fireEvent.click(within(categories()).getByRole("button", { name }));
const openAll = () => openCategory("All drinks");
const back = () => fireEvent.click(document.querySelector('.all-drinks-bubbles .chip[aria-expanded="true"]') as HTMLButtonElement);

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

it("puts a favourites heart on every drink in the list", () => {
  renderBook();
  openAll();
  const hearts = screen.getAllByRole("button", { name: / to favorites$/ });
  expect(hearts.length).toBeGreaterThan(5);

  // Open, then the heart: the row keeps its controls in one column, with no dropdown.
  const heart = hearts[0]!;
  const entry = heart.closest(".all-drink-entry") as HTMLElement;
  const buttons = within(entry).getAllByRole("button");
  expect(buttons[1]).toBe(heart);
  expect(within(entry).queryByRole("combobox")).toBeNull();
  expect(heart.querySelector("svg")).toBeTruthy();
});

it("keeps a drink from the list in the rail's favorites", () => {
  renderBook();
  openAll();
  expect(screen.queryByRole("group", { name: "Favorite drinks" })).toBeNull();

  const heart = screen.getAllByRole("button", { name: /^Add .* to favorites$/ })[0]!;
  const name = (heart.getAttribute("aria-label") ?? "").replace(/^Add /, "").replace(/ to favorites$/, "");
  fireEvent.click(heart);

  // It sits in the rail as a shortcut, and the browser remembers it.
  const rail = screen.getByRole("group", { name: "Favorite drinks" });
  expect(within(rail).getByRole("button", { name: `Open favorite ${name}` })).toBeTruthy();
  expect(JSON.parse(localStorage.getItem("pourFavorites") ?? "[]")).toHaveLength(1);

  // The heart fills, and one more tap takes the shortcut away. Scope it to the row:
  // the rail's shortcut carries the same label.
  const entry = heart.closest(".all-drink-entry") as HTMLElement;
  const filled = within(entry).getByRole("button", { name: `Remove ${name} from favorites` });
  expect(filled.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(filled);
  expect(screen.queryByRole("group", { name: "Favorite drinks" })).toBeNull();
});

it("takes a drink you saved off the list and keeps it off", () => {
  const saved = seedSavedDrink();
  const first = renderBook();
  openAll();
  fireEvent.click(screen.getByRole("button", { name: `Remove ${saved.name} from your drinks` }));

  // Gone from the list, and remembered in this browser.
  expect(screen.queryByRole("button", { name: `Remove ${saved.name} from your drinks` })).toBeNull();
  expect(screen.queryAllByRole("button", { name: saved.name })).toHaveLength(0);
  expect(JSON.parse(localStorage.getItem("pourRemovedDrinks") ?? "[]")).toEqual([`custom-${saved.id}`]);

  // A fresh visit does not bring it back, and the free drinks are still there.
  first.unmount();
  renderBook();
  openAll();
  expect(screen.queryAllByRole("button", { name: saved.name })).toHaveLength(0);
  expect(document.querySelectorAll(".all-drink-entry")).toHaveLength(40);
});

it("keeps the bin beside every drink you saved, inside your own categories too", async () => {
  seedSavedDrink();
  renderBook();
  // The add box lives on the honeycomb menu; a new category does not jump away.
  fireEvent.change(screen.getByRole("textbox", { name: "New category name" }), { target: { value: "Mine" } });
  fireEvent.click(screen.getByRole("button", { name: "Add this category" }));
  openCategory("Mine");

  // The new category opens empty: nothing to list, so nothing to remove.
  expect(screen.queryAllByRole("button", { name: /from your drinks$/ })).toHaveLength(0);

  // Back on the full list the saved drink keeps its bin, and no dropdown is left behind.
  // The drinks gather into the category bubble before the menu returns.
  back();
  await waitFor(() => expect(document.querySelector(".book-expanded-panel")).toBeNull());
  openAll();
  expect(screen.queryAllByRole("combobox")).toHaveLength(0);
  expect(screen.getAllByRole("button", { name: /from your drinks$/ })).toHaveLength(1);
});
