import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

const openBook = () =>
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);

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

it("puts one remove control in the column beside each drink", () => {
  openBook();
  // No favourites star is left anywhere in the book.
  expect(screen.queryAllByRole("button", { name: /favorites/i })).toHaveLength(0);

  const row = screen.getAllByRole("button", { name: /^Remove .* from your drinks$/ })[0]!;
  const entry = row.closest(".all-drink-entry") as HTMLElement;
  // That column holds the bin and nothing under it.
  expect(within(entry).getAllByRole("button")).toHaveLength(2);
  expect(within(entry).queryByRole("combobox")).toBeNull();
  expect(within(entry).getAllByRole("button")[1]).toBe(row);
  expect(row.querySelector("svg")).toBeTruthy();
});

it("takes a drink off the list and keeps it off", () => {
  const first = openBook();
  const bin = screen.getAllByRole("button", { name: /^Remove Almond Date Shake from your drinks$/ })[0]!;
  fireEvent.click(bin);

  // Gone from the list, and remembered in this browser.
  expect(screen.queryByRole("button", { name: /^Remove Almond Date Shake from your drinks$/ })).toBeNull();
  expect(screen.queryAllByRole("button", { name: "Almond Date Shake" })).toHaveLength(0);
  expect(JSON.parse(localStorage.getItem("pourRemovedDrinks") ?? "[]")).toEqual(["almonddateshake44"]);

  // A fresh visit does not bring it back, and the other drinks are still there.
  first.unmount();
  openBook();
  expect(screen.queryAllByRole("button", { name: "Almond Date Shake" })).toHaveLength(0);
  expect(screen.getAllByRole("button", { name: /^Remove .* from your drinks$/ }).length).toBeGreaterThan(5);
});

it("keeps the bin beside every drink, inside your own categories too", () => {
  openBook();
  fireEvent.change(screen.getByRole("textbox", { name: "New category name" }), { target: { value: "Mine" } });
  fireEvent.click(screen.getByRole("button", { name: "Add this category" }));

  // The new category opens empty: nothing to list, so nothing to remove.
  expect(screen.queryAllByRole("button", { name: /from your drinks$/ })).toHaveLength(0);

  // Back on the full list every row keeps its bin, and no dropdown is left in the column.
  fireEvent.click(within(screen.getByRole("group", { name: "Drink categories" })).getByRole("button", { name: /^All drinks/ }));
  expect(screen.queryAllByRole("combobox")).toHaveLength(0);
  expect(screen.getAllByRole("button", { name: /from your drinks$/ }).length).toBeGreaterThan(5);
});
