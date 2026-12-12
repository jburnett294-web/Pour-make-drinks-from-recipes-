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

const FILTER_LABELS: Record<string, string> = {
  all: "All drinks",
  healthy: "Healthy",
  sweet: "Sweet",
  boozy: "Boozy",
  sodas: "Sodas",
};
const openBook = (filter: string) => {
  const app = render(<PourApp drinkId="__playground" filter={filter} onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  // The book opens on the honeycomb; a category opens its drinks screen.
  fireEvent.click(within(screen.getByRole("group", { name: "Drink categories" })).getByRole("button", { name: FILTER_LABELS[filter] ?? filter }));
  return app;
};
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

it("lists the ten free drinks in Sodas, with a mark where a bin would be", () => {
  // Boozy asks for Pour Plus, so the categories open with the unlock saved.
  localStorage.setItem("pourPlus", "1");
  const saved = [
    { id: "s1", name: "Soother", labels: ["Lime juice", "Water"] },
    { id: "s2", name: "Sweeter", labels: ["Grenadine", "Coconut cream"] },
    { id: "s3", name: "Spirit Mix", labels: ["Gin", "Lime juice"] },
  ];
  localStorage.setItem(
    "pourPersonalMade",
    JSON.stringify(
      saved.map((drink) => ({
        id: drink.id,
        name: drink.name,
        ingredients: drink.labels.map((label, index) => ({
          id: `${drink.id}-${index}`,
          label,
          color: "#ccc",
          ounces: 2,
          amount: 2,
          unit: "oz",
        })),
        totalOz: drink.labels.length * 2,
        glass: "Highball · 12 oz",
        method: "shake",
      })),
    ),
  );

  // Each character category lists only drinks you saved that read that way.
  for (const [label, own] of [
    ["Healthy", "Soother"],
    ["Sweet", "Sweeter"],
    ["Boozy", "Spirit Mix"],
  ] as const) {
    const app = openBook(label.toLowerCase());
    const names = rows().map((row) => row.name);
    expect(names).toContain(own);
    // The ten sodas read none of these, so they stay in Sodas.
    expect(names.some((name) => /^Dirty /.test(name))).toBe(false);
    // Your own drink has a bin; a free drink never does.
    expect(rows().find((row) => row.name === own)?.bin).toBe(true);
    app.unmount();
  }

  const app = openBook("sodas");
  const listed = rows();
  expect(listed).toHaveLength(10);
  expect(listed.every((row) => row.kept)).toBe(true);
  expect(listed.every((row) => !row.bin)).toBe(true);
  // The ten are the dirty sodas that come with the free app.
  expect(listed.every((row) => /^Dirty /.test(row.name))).toBe(true);
  app.unmount();
});

it("will not remove a free drink, but removes one you saved", () => {
  const saved = seedSavedDrink();
  openBook("all");

  // No bin exists for a free drink, so there is nothing to click.
  expect(screen.queryByRole("button", { name: /^Remove Dirty Cherry Cola from your drinks$/ })).toBeNull();
  // Nothing is drawn where the bin would be: the column is simply empty.
  const row = Array.from(document.querySelectorAll(".all-drink-entry")).find((entry) =>
    entry.textContent?.includes("Dirty Cherry Cola"),
  )!;
  expect(row.querySelector(".drink-kept")?.childElementCount).toBe(0);

  // The drink you saved can go, and the free drinks stay.
  const before = rows().length;
  expect(before).toBe(41);
  fireEvent.click(screen.getByRole("button", { name: `Remove ${saved.name} from your drinks` }));
  expect(rows().length).toBe(before - 1);
  expect(rows().some((entry) => entry.name === saved.name)).toBe(false);
  expect(rows().filter((entry) => entry.kept).length).toBe(40);
});
