import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

const openBook = () => {
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
};

const categories = () => screen.getByRole("group", { name: "Drink categories" });
const openCategory = (name: string) =>
  fireEvent.click(within(categories()).getByRole("button", { name }));
const back = () => fireEvent.click(document.querySelector('.all-drinks-bubbles .chip[aria-expanded="true"]') as HTMLButtonElement);
const addCategory = (name: string) => {
  fireEvent.change(screen.getByRole("textbox", { name: "New category name" }), { target: { value: name } });
  fireEvent.click(screen.getByRole("button", { name: "Add this category" }));
};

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

it("adds a category of your own to the honeycomb, and opens it", () => {
  openBook();
  addCategory("Sunday drinks");

  // It joins the menu, and the menu stays in front so you can see it.
  const chip = within(categories()).getByRole("button", { name: /^Sunday drinks/ });
  expect(chip).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  // It survives a reload: it is kept in this browser.
  expect(JSON.parse(localStorage.getItem("pourCategories") ?? "[]")).toHaveLength(1);

  // A tap opens its own drinks screen, empty as promised.
  fireEvent.click(chip);
  expect(screen.getByRole("heading", { name: "Sunday drinks" })).toBeTruthy();
  expect(screen.getByText(/Nothing filed here yet/)).toBeTruthy();
});

it("keeps a drink you filed in a category when it leaves the list", () => {
  openBook();
  addCategory("Party");

  // The new category opens with nothing in it.
  openCategory("Party");
  expect(screen.getByText(/Nothing filed here yet/)).toBeTruthy();
  back();

  // All drinks holds the free drinks, with no bin to take them away.
  openCategory("All drinks");
  expect(document.querySelectorAll(".all-drink-entry")).toHaveLength(40);
  expect(screen.queryAllByRole("button", { name: /from your drinks$/ })).toHaveLength(0);

  // The category is still on the menu, and still empty.
  back();
  openCategory("Party");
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
  addCategory("Sunday drinks");
  expect(within(categories()).getByRole("button", { name: /^Sunday drinks/ })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Remove the Sunday drinks category" }));

  first.unmount();
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  expect(within(categories()).queryByRole("button", { name: /^Sunday drinks/ })).toBeNull();
  expect(within(categories()).getByRole("button", { name: "Healthy" })).toBeTruthy();
});
