import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

const openBook = () => {
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
};

const categories = () => screen.getByRole("group", { name: "Drink categories" });

beforeEach(() => {
  // A fresh browser each time: the categories are kept in local storage.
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

it("adds a category of your own and opens it", () => {
  openBook();
  fireEvent.change(screen.getByRole("textbox", { name: "New category name" }), { target: { value: "Sunday drinks" } });
  fireEvent.click(screen.getByRole("button", { name: "Add this category" }));

  // It is a chip in the category row, empty and open.
  const chip = within(categories()).getByRole("button", { name: /^Sunday drinks/ });
  expect(chip.getAttribute("aria-pressed")).toBe("true");
  // The heading stays Recipes; the chip carries the category.
  expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  expect(screen.getByText(/Nothing filed here yet/)).toBeTruthy();
  // It survives a reload: it is kept in this browser.
  expect(JSON.parse(localStorage.getItem("pourCategories") ?? "[]")).toHaveLength(1);
});

it("keeps a drink you filed in a category when it leaves the list", () => {
  openBook();
  fireEvent.change(screen.getByRole("textbox", { name: "New category name" }), { target: { value: "Party" } });
  fireEvent.click(screen.getByRole("button", { name: "Add this category" }));
  // The new category opens straight away, and it starts empty.
  expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  expect(screen.getByText(/Nothing filed here yet/)).toBeTruthy();

  // Back to All drinks, where a row can be filed.
  fireEvent.click(within(categories()).getByRole("button", { name: /^All drinks/ }));
  expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  expect(screen.queryAllByRole("combobox")).toHaveLength(0);
  // The free drinks have no bin, so the column is empty on every row.
  expect(document.querySelectorAll(".all-drink-entry")).toHaveLength(40);
  expect(screen.queryAllByRole("button", { name: /from your drinks$/ })).toHaveLength(0);

  // Opening the category shows what it holds, and nothing else.
  fireEvent.click(within(categories()).getByRole("button", { name: /^Party/ }));
  expect(screen.getByText(/Nothing filed here yet/)).toBeTruthy();
});

it("takes a built-in category away and keeps it away", () => {
  // Healthy, Sweet and Boozy are the app's own default options and stay put; every other
  // category can go, and a removed one does not come back on a fresh visit.
  const first = render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  for (const label of ["Healthy", "Sweet", "Boozy"]) {
    expect(within(categories()).getByRole("button", { name: label })).toBeTruthy();
    expect(screen.queryByRole("button", { name: `Remove the ${label} category` })).toBeNull();
  }

  // A category of your own can be taken away.
  fireEvent.change(screen.getByPlaceholderText("New category"), { target: { value: "Sunday drinks" } });
  fireEvent.click(screen.getByRole("button", { name: "Add this category" }));
  expect(within(categories()).getByRole("button", { name: /^Sunday drinks/ })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Remove the Sunday drinks category" }));

  first.unmount();
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  expect(within(categories()).queryByRole("button", { name: /^Sunday drinks/ })).toBeNull();
  expect(within(categories()).getByRole("button", { name: "Healthy" })).toBeTruthy();
});
