import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";
import { isLocked } from "@/lib/pour";
import { RECIPES } from "@/lib/recipes";

it("heads the book Recipes while the category chip stays All drinks", () => {
  render(
    <PourApp
      drinkId="__playground"
      filter="all"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
    />,
  );
  // The book's own heading is Recipes; the category chip is not.
  expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  const chip = within(screen.getByRole("group", { name: "Drink categories" })).getByRole("button", {
    name: /^All drinks/,
  });
  expect(chip.textContent).toBe("All drinks");
  expect(
    within(screen.getByRole("group", { name: "Drink categories" })).queryByRole("button", {
      name: /^Recipes/,
    }),
  ).toBeNull();

  // Its icon is drawn as a book: a spine, a cover and a ribbon, not four tiles.
  const icon = chip.querySelector(".category-icon svg")!;
  const paths = Array.from(icon.querySelectorAll("path")).map(
    (path) => path.getAttribute("d") ?? "",
  );
  expect(paths.length).toBe(3);
  expect(paths.join(" ")).toContain("A2 2 0 0 1 6 3.5");
  expect(icon.querySelectorAll("rect")).toHaveLength(0);

  // The rail's All drinks chip stays All drinks and still opens the same book.
  const rail = within(document.querySelector(".side") as HTMLElement).getByRole("button", {
    name: "All drinks",
  });
  fireEvent.click(rail);
  expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
});

it("keeps the Recipes heading and shows the free drinks even when filter starts as comm", () => {
  render(
    <PourApp
      drinkId="__playground"
      filter="comm"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
    />,
  );
  expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "Community" })).toBeNull();
  const entries = Array.from(document.querySelectorAll(".all-drink-entry strong")).map(
    (node) => node.textContent ?? "",
  );
  // The book's own drinks, and none of the community's.
  expect(entries).toHaveLength(40);
  for (const name of entries) {
    // No drink is named after a shop-bought brand.
    expect(name.toLowerCase()).not.toMatch(
      /\b(?:coke|coca-cola|pepsi|dr\.?\s*pepper|sprite|7up|fanta|mountain dew)\b/,
    );
  }
  // The ten sodas, juices, sweet and healthy drinks, and nothing else.
  expect(entries.sort()).toEqual(
    RECIPES.filter((recipe) => recipe.free)
      .map((recipe) => recipe.name)
      .sort(),
  );
});

it("makes all 40 default drinks non-removable and locks Boozy behind the paywall", () => {
  render(
    <PourApp
      drinkId="__playground"
      filter="all"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
    />,
  );
  const categories = screen.getByRole("group", { name: "Drink categories" });

  // All drinks holds the 40 that come with Pour; each drink category holds ten.
  for (const [catName, count] of [["All drinks", 40], ["Sodas", 10], ["Juices", 10], ["Sweet", 10], ["Healthy", 10]] as const) {
    fireEvent.click(within(categories).getByRole("button", { name: catName }));
    const entries = Array.from(document.querySelectorAll(".all-drink-entry"));
    expect(entries).toHaveLength(count);
    expect(entries.every((entry) => Boolean(entry.querySelector(".drink-kept")))).toBe(true);
    expect(entries.every((entry) => !entry.querySelector(".drink-remove"))).toBe(true);
  }

  // The other categories hold none of them, and say so instead of drawing an empty page.
  for (const emptyCat of ["Seasonal"]) {
    fireEvent.click(within(categories).getByRole("button", { name: emptyCat }));
    expect(document.querySelectorAll(".all-drink-entry")).toHaveLength(0);
    expect(
      screen.getByText(/No drinks here yet\. Make and save a drink in the Pour Playground/),
    ).toBeTruthy();
  }

  const boozyChip = within(categories).getByRole("button", { name: "Boozy" });
  expect(within(boozyChip).getByRole("img", { name: "Locked" })).toBeTruthy();
  fireEvent.click(boozyChip);
  expect(screen.getByRole("heading", { name: "Pour Plus" })).toBeTruthy();

  // The community's own drinks need Pour Plus, and only Pour Plus.
  const shared = RECIPES.find((item) => item.cat === "comm")!;
  expect(isLocked(shared, { unlocked: false, owned: [] })).toBe(true);
  expect(isLocked({ ...shared, na: true, free: true }, { unlocked: false, owned: [] })).toBe(true);
  expect(isLocked(shared, { unlocked: true, owned: [] })).toBe(false);
});
