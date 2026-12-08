import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";
import { RECIPES } from "@/lib/recipes";
import { characterOf } from "@/lib/pour";

const DEFAULTS = [
  "Kiwi Spinach Starter",
  "Rooibos Vanilla Rooftop",
  "Tomato Basil Cooler",
  "Apple Cucumber Press",
  "Almond Honey Sip",
  "Green Tea Peach Calm",
  "Watermelon Rose Press",
  "Tamarind Ginger Fizz",
  "Grape Sea Buck",
  "Coconut Lime Hydrator",
];

const openBook = (filter: string) =>
  render(<PourApp drinkId="__playground" filter={filter} onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
const categories = () => screen.getByRole("group", { name: "Drink categories" });
const rows = () =>
  Array.from(document.querySelectorAll(".all-drink-entry")).map((entry) => ({
    name: entry.querySelector("strong")?.textContent ?? "",
    kept: Boolean(entry.querySelector(".drink-kept")),
    bin: Boolean(entry.querySelector(".drink-remove")),
  }));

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

it("opens each character category on the free drinks that belong to it, with no bin on them", () => {
  for (const label of ["Healthy", "Sweet", "Boozy"]) {
    const app = openBook(label.toLowerCase());
    fireEvent.click(within(categories()).getByRole("button", { name: label }));

    const listed = rows();
    const locked = listed.filter((row) => row.kept).map((row) => row.name);
    // Every free drink that belongs in this category is there, in name order, first.
    const expected = DEFAULTS.filter((name) => {
      const recipe = RECIPES.find((item) => item.name === name)!;
      return characterOf(recipe.ing)[label.toLowerCase() as "healthy" | "sweet" | "boozy"];
    }).sort((a, b) => a.localeCompare(b));
    expect(locked).toEqual(expected);
    // The ten free drinks are all healthy, so only Healthy holds them.
    if (label === "Healthy") expect(locked.length).toBeGreaterThan(0);
    else expect(locked).toEqual([]);
    expect(listed.slice(0, locked.length).every((row) => row.kept)).toBe(true);

    // Everything after them keeps its bin, and nothing locked has one.
    expect(listed.slice(locked.length).every((row) => row.bin)).toBe(true);
    expect(listed.filter((row) => row.kept).every((row) => !row.bin)).toBe(true);
    expect(screen.getByText(/drinks that come with Pour/)).toBeTruthy();
    app.unmount();
  }
});

it("will not remove a free drink, but removes one that was added later", () => {
  openBook("healthy");
  fireEvent.click(within(categories()).getByRole("button", { name: "Healthy" }));

  // No bin exists for a free drink, so there is nothing to click.
  expect(screen.queryByRole("button", { name: /^Remove Almond Honey Sip from your drinks$/ })).toBeNull();
  // Nothing is drawn where the bin would be: the column is simply empty.
  const row = Array.from(document.querySelectorAll(".all-drink-entry")).find((entry) => entry.textContent?.includes("Almond Honey Sip"))!;
  expect(row.querySelector(".drink-kept")?.childElementCount).toBe(0);

  // One of the extras can still go, and stays gone after a reload.
  const before = rows().length;
  const extra = rows().find((row) => row.bin)!;
  fireEvent.click(screen.getByRole("button", { name: `Remove ${extra.name} from your drinks` }));
  expect(rows().length).toBe(before - 1);
  expect(rows().some((row) => row.name === extra.name)).toBe(false);
  expect(rows().filter((row) => row.kept).length).toBe(10);
});
