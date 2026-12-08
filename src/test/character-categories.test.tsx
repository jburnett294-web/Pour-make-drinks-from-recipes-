import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";
import { RECIPES } from "@/lib/recipes";
import { characterOf } from "@/lib/pour";

const openBook = () =>
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
const categories = () => screen.getByRole("group", { name: "Drink categories" });
const listed = () =>
  Array.from(document.querySelectorAll(".all-drink-entry"))
    .map((entry) => entry.querySelector("strong")?.textContent ?? "");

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

it("adds Healthy, Sweet and Boozy as the default categories, which cannot be removed", () => {
  openBook();
  for (const label of ["Healthy", "Sweet", "Boozy"]) {
    expect(within(categories()).getByRole("button", { name: label })).toBeTruthy();
    // Locked: no × hangs off any of them.
    expect(screen.queryByRole("button", { name: `Remove the ${label} category` })).toBeNull();
  }
});

it("lists exactly the drinks that read that way", () => {
  openBook();
  for (const [label, key] of [["Healthy", "healthy"], ["Sweet", "sweet"], ["Boozy", "boozy"]] as const) {
    fireEvent.click(within(categories()).getByRole("button", { name: label }));
    expect(screen.getByRole("heading", { name: label })).toBeTruthy();
    const expected = RECIPES.filter((recipe) => characterOf(recipe.ing)[key]).map((recipe) => recipe.name).sort();
    expect(listed().sort()).toEqual(expected);
    expect(expected.length).toBeGreaterThan(0);
  }
});

it("reads whole ingredient words, so ginger ale is not a gin drink", () => {
  // "Ginger" must not read as gin, nor "grapefruit" as a grape spirit.
  expect(characterOf([{ n: "Ginger ale" }, { n: "Lime juice" }])).toEqual({ healthy: true, sweet: false, boozy: false });
  // Sugar is what makes a drink sweet, not the fruit in it.
  expect(characterOf([{ n: "Orange juice" }])).toEqual({ healthy: true, sweet: false, boozy: false });
  expect(characterOf([{ n: "Honey syrup" }, { n: "Water" }])).toEqual({ healthy: true, sweet: false, boozy: false });
  expect(characterOf([{ n: "Grenadine" }, { n: "Ginger ale" }])).toEqual({ healthy: false, sweet: true, boozy: false });
  expect(characterOf([{ n: "Grapefruit juice" }])).toEqual({ healthy: true, sweet: false, boozy: false });
  // Real spirits and beers still count.
  expect(characterOf([{ n: "Gin" }]).boozy).toBe(true);
  expect(characterOf([{ n: "Pale ale" }]).boozy).toBe(true);
  expect(characterOf([{ n: "Irish whiskey" }]).boozy).toBe(true);
});

it("draws each category with the same mark the playground uses", () => {
  openBook();
  // The playground's three marks: leaf, shot glass and wrapped sweet.
  const marks = {
    Healthy: ["M4 20c0-8 5-14 16-15 1 11-5 16-13 16H4z", "M6 18C9 14 12 12 17 10"],
    Boozy: ["M5 4h14l-2 15a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 4z", "M6.2 10h11.6"],
    Sweet: ["M7.5 8.5 4 5M16.5 8.5 20 5M7.5 15.5 4 19M16.5 15.5 20 19"],
  } as const;

  for (const [label, paths] of Object.entries(marks)) {
    const chip = within(categories()).getByRole("button", { name: label });
    const drawn = Array.from(chip.querySelectorAll(".category-icon svg path")).map((path) => path.getAttribute("d"));
    for (const path of paths) expect(drawn).toContain(path);
  }

  // Healthy is a leaf, not the person outline it fell back to before.
  const healthy = within(categories()).getByRole("button", { name: "Healthy" });
  expect(healthy.querySelectorAll(".category-icon svg circle")).toHaveLength(0);
  expect(within(categories()).getByRole("button", { name: "Sweet" }).querySelectorAll(".category-icon svg circle")).toHaveLength(1);
});

it("leaves boozy drinks out of Healthy, and a spirit in Boozy", () => {
  openBook();
  fireEvent.click(within(categories()).getByRole("button", { name: "Healthy" }));
  expect(listed()).not.toContain("Margarita");

  fireEvent.click(within(categories()).getByRole("button", { name: "Boozy" }));
  expect(listed()).toContain("Margarita");
  expect(listed()).not.toContain("Aloe Vera Limeade");
});
