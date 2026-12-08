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

const search = () => screen.getByRole("searchbox", { name: "Search drinks by name" });
const listed = () =>
  screen.getAllByRole("button", { name: /^Remove .* from your drinks$/ })
    .map((bin) => bin.closest(".all-drink-entry")!.querySelector("strong")!.textContent ?? "");

it("narrows the list to drinks whose name matches", () => {
  openBook();
  expect(listed().length).toBeGreaterThan(10);

  fireEvent.change(search(), { target: { value: "aloe" } });
  expect(listed()).toEqual(["Aloe Vera Limeade"]);
  expect(screen.getByText(/1 drink matching “aloe”/)).toBeTruthy();

  // Not case-sensitive, and matches anywhere in the name.
  fireEvent.change(search(), { target: { value: "BEET" } });
  expect(listed().every((name) => name.toLowerCase().includes("beet"))).toBe(true);
  expect(listed().length).toBeGreaterThan(0);
});

it("says when nothing matches, and clears back to the whole list", () => {
  openBook();
  fireEvent.change(search(), { target: { value: "zzzz" } });
  // Nothing is left to list, so no row and no bin.
  expect(document.querySelectorAll(".all-drink-entry")).toHaveLength(0);
  expect(screen.getByText(/No drink here matches “zzzz”/)).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Clear the search" }));
  expect((search() as HTMLInputElement).value).toBe("");
  expect(listed().length).toBeGreaterThan(10);
});

it("only searches inside the category that is open", () => {
  openBook();
  fireEvent.click(within(screen.getByRole("group", { name: "Drink categories" })).getByRole("button", { name: /^Healthy/ }));
  const inCategory = listed();
  expect(inCategory.length).toBeGreaterThan(0);

  // A drink outside the category does not show, even though the book holds it.
  fireEvent.change(search(), { target: { value: "a" } });
  const narrowed = listed();
  expect(narrowed.length).toBeLessThanOrEqual(inCategory.length);
  expect(narrowed.every((name) => name.toLowerCase().includes("a"))).toBe(true);

  // Changing category empties the box.
  fireEvent.click(within(screen.getByRole("group", { name: "Drink categories" })).getByRole("button", { name: /^Sweet/ }));
  expect((search() as HTMLInputElement).value).toBe("");
});
