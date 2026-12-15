import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PourApp } from "@/components/pour/PourApp";
import { isLocked } from "@/lib/pour";
import { RECIPES } from "@/lib/recipes";

afterEach(() => {
  localStorage.removeItem("pourPlus");
  localStorage.removeItem("pourFavorites");
  localStorage.removeItem("pourRemovedDrinks");
  vi.useRealTimers();
});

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
  // The book pins itself to the phone frame, so only the drink list scrolls.
  expect(document.querySelector(".pour.frame-open .all-drinks-inline")).toBeTruthy();
  const chip = within(screen.getByRole("group", { name: "Drink categories" })).getByRole("button", {
    name: /^All drinks/,
  });
  expect(chip.querySelector(".category-label")?.textContent).toBe("All drinks");
  expect(chip.querySelector(".category-sub")?.textContent).toBe("Every recipe");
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
  // The book opens on the honeycomb; open its all-drinks screen to see the drinks.
  fireEvent.click(within(screen.getByRole("group", { name: "Drink categories" })).getByRole("button", { name: "All drinks" }));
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

it("makes all 40 default drinks non-removable and locks Boozy and Seasonal", () => {
  render(
    <PourApp
      drinkId="__playground"
      filter="all"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
    />,
  );
  // All drinks holds the 40 that come with Pour; each drink category holds ten.
  for (const [catName, count] of [["All drinks", 40], ["Sodas", 10], ["Juices", 10], ["Sweet", 10], ["Healthy", 10]] as const) {
    fireEvent.click(within(screen.getByRole("group", { name: "Drink categories" })).getByRole("button", { name: catName }));
    const entries = Array.from(document.querySelectorAll(".all-drink-entry"));
    expect(entries).toHaveLength(count);
    expect(entries.every((entry) => Boolean(entry.querySelector(".drink-kept")))).toBe(true);
    expect(entries.every((entry) => !entry.querySelector(".drink-remove"))).toBe(true);
    // Collapse the inline expanded panel before opening the next category.
    fireEvent.click(within(screen.getByRole("group", { name: "Drink categories" })).getByRole("button", { name: catName }));
  }

  // Seasonal is a paid category too: its chip is locked and opens the offer.
  const seasonalChip = within(screen.getByRole("group", { name: "Drink categories" })).getByRole("button", { name: "Seasonal" });
  expect(within(seasonalChip).getByRole("img", { name: "Locked" })).toBeTruthy();
  fireEvent.click(seasonalChip);
  expect(screen.getByRole("heading", { name: "Pour Plus" })).toBeTruthy();
  // The offer shows the new price and the warm reason to support it.
  expect(screen.getByRole("button", { name: /Subscribe for \$1\.99\/mo/ })).toBeTruthy();
  expect(screen.getByText(/keeps the bar open for home mixers/i)).toBeTruthy();
  expect(screen.queryByText(/pays the small makers/i)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Not now" }));

  const boozyChip = within(screen.getByRole("group", { name: "Drink categories" })).getByRole("button", { name: "Boozy" });
  expect(within(boozyChip).getByRole("img", { name: "Locked" })).toBeTruthy();
  fireEvent.click(boozyChip);
  expect(screen.getByRole("heading", { name: "Pour Plus" })).toBeTruthy();

  // Community drinks need Pour Plus too.
  const shared = RECIPES.find((item) => item.cat === "comm")!;
  expect(isLocked(shared, { unlocked: false, owned: [] })).toBe(true);
  expect(isLocked({ ...shared, na: true, free: true }, { unlocked: false, owned: [] })).toBe(true);
  expect(isLocked(shared, { unlocked: true, owned: [] })).toBe(false);
});

const seasonalNames = () =>
  Array.from(document.querySelectorAll(".all-drink-entry strong")).map(
    (node) => node.textContent ?? "",
  );

const openSeasonalAsMember = () => {
  localStorage.setItem("pourPlus", "1");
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
  fireEvent.click(within(categories).getByRole("button", { name: "Seasonal" }));
};

it("shows the ten Christmas drinks in December", () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 10));
  openSeasonalAsMember();
  const names = seasonalNames();
  expect(names).toHaveLength(10);
  expect(names).toContain("Frosted Cranberry Fizz");
  // Drinks with alcohol always sit at the bottom of the Seasonal list.
  expect(names.slice(-2)).toEqual(["Hearthside Rum", "Winter Gin Fizz"]);
  // Seasonal drinks come with the app: they have no bin and show the kept marker.
  const entries = Array.from(document.querySelectorAll(".all-drink-entry"));
  expect(entries.every((entry) => !entry.querySelector(".drink-remove"))).toBe(true);
  expect(entries.every((entry) => Boolean(entry.querySelector(".drink-kept")))).toBe(true);
});

it("swaps to the ten Valentine drinks on February 14", () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 1, 14));
  openSeasonalAsMember();
  const names = seasonalNames();
  expect(names).toHaveLength(10);
  expect(names).toContain("Rose Petal Spritz");
  expect(names).not.toContain("Frosted Cranberry Fizz");
});

it("swaps the Seasonal list when the app comes back in a new window", () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 10));
  openSeasonalAsMember();
  expect(seasonalNames()).toContain("Frosted Cranberry Fizz");
  const list = document.querySelector(".all-drink-recipes") as HTMLDivElement;
  list.scrollTop = 250;
  vi.setSystemTime(new Date(2026, 1, 14));
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
  fireEvent(document, new Event("visibilitychange"));
  const names = seasonalNames();
  expect(names).toHaveLength(10);
  expect(names).toContain("Rose Petal Spritz");
  expect(names).not.toContain("Frosted Cranberry Fizz");
  // The new window starts at the top, not where the old window was scrolled.
  expect(list.scrollTop).toBe(0);
});

it("starts the drink list at the top after a category change", () => {
  render(
    <PourApp
      drinkId="__playground"
      filter="all"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
    />,
  );
  fireEvent.click(within(screen.getByRole("group", { name: "Drink categories" })).getByRole("button", { name: "All drinks" }));
  const list = document.querySelector(".all-drink-recipes") as HTMLDivElement;
  list.scrollTop = 300;
  // A new search starts the list at the top, not where the old one ended.
  fireEvent.change(screen.getByRole("searchbox", { name: "Search drinks by name" }), { target: { value: "dirty" } });
  expect(list.scrollTop).toBe(0);
});

it("takes a favorite from a closed season out of the rail", () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 10));
  localStorage.setItem("pourFavorites", JSON.stringify(["festivefrostedfizz"]));
  render(
    <PourApp
      drinkId="__playground"
      filter="all"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
    />,
  );
  const side = document.querySelector(".side") as HTMLElement;
  expect(within(side).getByRole("button", { name: "Open favorite Frosted Cranberry Fizz" })).toBeTruthy();
  vi.setSystemTime(new Date(2026, 1, 14));
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
  fireEvent(document, new Event("visibilitychange"));
  expect(within(side).queryByRole("button", { name: "Open favorite Frosted Cranberry Fizz" })).toBeNull();
});
