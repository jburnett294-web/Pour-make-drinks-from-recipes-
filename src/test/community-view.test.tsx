import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { PourApp } from "@/components/pour/PourApp";
import { RECIPES } from "@/lib/recipes";
import { seedCommunity } from "./community-fixture";

beforeEach(() => {
  seedCommunity();
});

// A community drink is a finished pour: the glass is full, and there is nothing to add.

function App() {
  const [drink, setDrink] = useState("");
  return (
    <PourApp
      drinkId={drink}
      filter="comm"
      onPick={setDrink}
      onHome={() => {}}
      onFilter={() => {}}
    />
  );
}

const openCommunityDrink = (): string => {
  localStorage.setItem("pourPlus", "1");
  render(<App />);
  const rail = document.querySelector("#side") as HTMLElement;
  fireEvent.click(within(rail).getByRole("button", { name: "Community" }));
  const card = document.querySelector<HTMLElement>('button[aria-label*=", shared by @"]')!;
  const name = (card.getAttribute("aria-label") ?? "")
    .replace(/^\d+\.\s*/, "")
    .split(", shared by ")[0]!;
  fireEvent.click(card);
  return name;
};

afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
});

it("fills the glass of a community drink", () => {
  openCommunityDrink();
  // Every liquid in the recipe has a layer in the glass.
  expect(document.querySelectorAll(".layer").length).toBeGreaterThan(0);
  expect(document.querySelector(".status")?.textContent).toContain("Ready to serve");
});

it("shows no add buttons and no step boxes on a community drink", () => {
  openCommunityDrink();
  expect(document.querySelectorAll('input[type="checkbox"]').length).toBe(0);
  // The panel has no Add or Added button at all.
  expect(document.querySelectorAll(".panel .btn").length).toBe(0);
  // Nothing to empty either: the glass is a picture of the drink.
  expect(document.querySelector(".reset")).toBeNull();
});

it("hides the community steps and ingredients until the drink is bought", () => {
  vi.useFakeTimers();
  const name = openCommunityDrink();
  expect(screen.queryByRole("heading", { name: "Steps" })).toBeNull();
  expect(screen.queryByRole("heading", { name: "Ingredients" })).toBeNull();
  expect(screen.getByText("Recipe locked")).toBeTruthy();
  expect(screen.getByRole("button", { name: /^Buy & download: \$0\.99$/ })).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: /^Buy & download: \$0\.99$/ }));
  fireEvent.click(screen.getByRole("button", { name: /^Buy for \$0\.99/ }));
  act(() => {
    vi.advanceTimersByTime(1300);
  });

  expect(screen.getByRole("heading", { name: "Steps" })).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Ingredients" })).toBeTruthy();
  const recipe = RECIPES.find((entry) => entry.name === name)!;
  expect(JSON.parse(localStorage.getItem("pourOwned") ?? "[]")).toContain(recipe.id);
  expect(
    JSON.parse(localStorage.getItem("pourDownloaded") ?? "[]").some(
      (entry: { name?: string }) => entry.name === name,
    ),
  ).toBe(true);
});

it("turns the download button into a locked recipe before the drink is bought", () => {
  localStorage.setItem("pourPlus", "1");
  render(<App />);
  const rail = document.querySelector("#side") as HTMLElement;
  fireEvent.click(within(rail).getByRole("button", { name: "Community" }));
  const board = screen
    .getByRole("heading", { name: /^(Most loved|Top rising|Most downloaded|Most recent)$/ })
    .closest("section")!;
  const buy = within(board).getAllByRole("button", { name: /^Buy .+ for \$0\.99$/ })[0]!;
  fireEvent.click(buy);
  expect(screen.getByText("Recipe locked")).toBeTruthy();
  expect(JSON.parse(localStorage.getItem("pourDownloaded") ?? "[]")).toHaveLength(0);
});
