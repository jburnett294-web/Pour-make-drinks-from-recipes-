import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";
import { RECIPES } from "@/lib/recipes";
import { characterOf, matchesFilter } from "@/lib/pour";
import { FREE_DRINK_IDS, ICONIC_COCKTAIL_IDS } from "@/lib/recipes";

const openBook = () =>
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
const categories = () => screen.getByRole("group", { name: "Drink categories" });
const openCategory = (name: string) =>
  fireEvent.click(within(categories()).getByRole("button", { name }));
const back = (label: string) =>
  fireEvent.click(within(categories()).getByRole("button", { name: label }));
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

const savedDrink = (id: string, name: string, labels: string[]) => ({
  id,
  name,
  ingredients: labels.map((label, index) => ({
    id: `${id}-${index}`,
    label,
    color: "#ccc",
    ounces: 2,
    amount: 2,
    unit: "oz",
  })),
  totalOz: labels.length * 2,
  glass: "Highball · 12 oz",
  method: "shake",
});

it("lists exactly the drinks that read that way, the sodas and your own alike", async () => {
  // Boozy sits behind Pour Plus, so its list opens with the unlock saved.
  localStorage.setItem("pourPlus", "1");
  const saved = [
    savedDrink("s1", "Soother", ["Lime juice", "Water"]),
    savedDrink("s2", "Sweeter", ["Grenadine", "Coconut cream"]),
    savedDrink("s3", "Spirit Mix", ["Gin", "Lime juice"]),
  ];
  localStorage.setItem("pourPersonalMade", JSON.stringify(saved));
  openBook();

  // The book holds the free drinks, then the drinks saved in this browser.
  const book = [
    ...RECIPES.filter((recipe) => FREE_DRINK_IDS.has(recipe.id)),
    ...saved.map((drink) => ({
      name: drink.name,
      ing: drink.ingredients.map((ingredient) => ({ n: ingredient.label })),
    })),
  ].map((recipe) => recipe as never);

  const mine = { Healthy: "Soother", Sweet: "Sweeter", Boozy: "Spirit Mix" } as const;
  for (const [label, key] of [["Healthy", "healthy"], ["Sweet", "sweet"], ["Boozy", "boozy"]] as const) {
    openCategory(label);
    // The category's bubble heads its own drinks screen.
    expect(screen.getByRole("heading", { name: label })).toBeTruthy();
    const expected = book
      .filter((recipe) => matchesFilter(recipe, key))
      .map((recipe) => (recipe as { name: string }).name);
    // Boozy also holds the ten iconic cocktails, which come with Pour Plus.
    if (key === "boozy") {
      expected.push(...RECIPES.filter((recipe) => ICONIC_COCKTAIL_IDS.has(recipe.id)).map((recipe) => recipe.name));
    }
    expected.sort();
    expect(listed().sort()).toEqual(expected);
    // A soda reads none of these three, so no soda lands in them.
    expect(expected.some((name) => /^Dirty /.test(name))).toBe(false);
    // Your own drinks are filed by what they read.
    expect(expected).toContain(mine[label]);
    // Back on the honeycomb, no chip looks chosen: the menu is a chooser.
    // The drinks gather into the category bubble first, so the menu returns later.
    back(label);
    await waitFor(() =>
      expect(within(categories()).getByRole("button", { name: label }).getAttribute("aria-pressed")).toBe("false"),
    );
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

it("keeps each free drink in its own category", async () => {
  localStorage.setItem("pourPlus", "1");
  openBook();
  openCategory("Boozy");
  // Boozy holds the ten iconic cocktails, and no free drink lands in it.
  const cocktails = RECIPES.filter((recipe) => ICONIC_COCKTAIL_IDS.has(recipe.id)).map((recipe) => recipe.name).sort();
  expect(listed()).toEqual(cocktails);
  expect(listed()).toHaveLength(10);
  // A cocktail comes with Pour Plus: it has no bin and shows the kept marker.
  const cocktailEntries = Array.from(document.querySelectorAll(".all-drink-entry"));
  expect(cocktailEntries.every((entry) => Boolean(entry.querySelector(".drink-kept")))).toBe(true);
  expect(cocktailEntries.every((entry) => !entry.querySelector(".drink-remove"))).toBe(true);
  back("Boozy");
  await waitFor(() => expect(document.querySelector(".book-expanded-panel")).toBeNull());

  for (const label of ["Sodas", "Juices", "Sweet", "Healthy"]) {
    openCategory(label);
    expect(listed()).toHaveLength(10);
    back(label);
    await waitFor(() => expect(document.querySelector(".book-expanded-panel")).toBeNull());
  }
});
