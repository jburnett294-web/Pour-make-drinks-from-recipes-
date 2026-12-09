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
  expect(document.querySelectorAll(".all-drink-entry")).toHaveLength(40);

  fireEvent.change(search(), { target: { value: "grape" } });
  expect(document.querySelectorAll(".all-drink-entry strong")[0]?.textContent).toBe("Dirty Grape Soda");
  expect(document.querySelectorAll(".all-drink-entry")).toHaveLength(1);
  expect(screen.getByText(/1 drink matching “grape”/)).toBeTruthy();

  // Not case-sensitive, and matches anywhere in the name.
  fireEvent.change(search(), { target: { value: "COLA" } });
  const names = Array.from(document.querySelectorAll(".all-drink-entry strong")).map(
    (node) => node.textContent ?? "",
  );
  expect(names.sort()).toEqual(["Dirty Cherry Cola", "Dirty Classic Cola"]);
  expect(names.every((name) => name.toLowerCase().includes("cola"))).toBe(true);
});

it("says when nothing matches, and clears back to the whole list", () => {
  openBook();
  fireEvent.change(search(), { target: { value: "zzzz" } });
  // Nothing is left to list, so no row and no bin.
  expect(document.querySelectorAll(".all-drink-entry")).toHaveLength(0);
  expect(screen.getByText(/No drink here matches “zzzz”/)).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Clear the search" }));
  expect((search() as HTMLInputElement).value).toBe("");
  expect(document.querySelectorAll(".all-drink-entry")).toHaveLength(40);
});

it("only searches inside the category that is open", () => {
  openBook();
  fireEvent.click(within(screen.getByRole("group", { name: "Drink categories" })).getByRole("button", { name: /^Sodas/ }));
  expect(document.querySelectorAll(".all-drink-entry")).toHaveLength(10);

  // A drink outside the category does not show, even though the book holds it.
  fireEvent.change(search(), { target: { value: "grape" } });
  const narrowed = Array.from(document.querySelectorAll(".all-drink-entry strong")).map(
    (node) => node.textContent ?? "",
  );
  expect(narrowed).toEqual(["Dirty Grape Soda"]);

  // Changing category empties the box.
  fireEvent.click(within(screen.getByRole("group", { name: "Drink categories" })).getByRole("button", { name: /^Sweet/ }));
  expect((search() as HTMLInputElement).value).toBe("");
});
