import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";
import { characterOf } from "@/lib/pour";

const openBook = () =>
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
const categories = () => screen.getByRole("group", { name: "Drink categories" });

const subtitle = (name: string) => {
  const row = Array.from(document.querySelectorAll(".all-drink-entry")).find(
    (entry) => entry.querySelector("strong")?.textContent === name,
  );
  return row?.querySelector("small")?.textContent ?? "";
};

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

it("names each row by what the drink is, not by its alcohol", () => {
  openBook();
  // The free drinks are all tall glasses, and say what they are.
  expect(subtitle("Almond Honey Sip")).toBe("Tall glass · Healthy");
  expect(subtitle("Kiwi Spinach Starter")).toBe("Tall glass · Healthy");
  expect(screen.queryByText(/Non-alcoholic/)).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Boozy" }));
  const kinds = Array.from(document.querySelectorAll(".all-drink-entry small")).map((node) => node.textContent ?? "");
  expect(kinds.length).toBeGreaterThan(0);
  expect(kinds.every((text) => /· (Healthy|Sweet|Boozy)$/.test(text))).toBe(true);

  fireEvent.click(screen.getByRole("button", { name: "Sweet" }));
  const sweet = Array.from(document.querySelectorAll(".all-drink-entry small")).map((node) => node.textContent ?? "");
  expect(sweet.every((text) => /· (Healthy|Sweet|Boozy)$/.test(text))).toBe(true);
});

it("reads the same word the playground marks do", () => {
  expect(characterOf([{ n: "Vodka" }, { n: "Lime juice" }])).toMatchObject({ boozy: true });
  expect(characterOf([{ n: "Grenadine" }, { n: "Ginger ale" }])).toMatchObject({ boozy: false, sweet: true });
  expect(characterOf([{ n: "Cucumber juice" }, { n: "Water" }])).toMatchObject({ healthy: true, sweet: false, boozy: false });
});
