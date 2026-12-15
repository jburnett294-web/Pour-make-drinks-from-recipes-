import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, expect, it } from "vitest";

import { PourApp } from "@/components/pour/PourApp";
import { seedCommunity } from "./community-fixture";

beforeEach(() => {
  seedCommunity();
  // Community is part of Pour Plus, so these tests start with the unlock saved.
  localStorage.setItem("pourPlus", "1");
});

// Community drinks open with Pour Plus. Buying one with points is the community
// market: the buyer gets the recipe and its maker gets every point.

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

const openCommunity = () => {
  render(<App />);
  const rail = document.querySelector("#side") as HTMLElement;
  fireEvent.click(within(rail).getByRole("button", { name: "Community" }));
};

const openCommunityDrink = (): string => {
  openCommunity();
  const card = document.querySelector<HTMLElement>('button[aria-label*=", shared by @"]')!;
  const name = (card.getAttribute("aria-label") ?? "")
    .replace(/^\d+\.\s*/, "")
    .split(", shared by ")[0]!;
  fireEvent.click(card);
  return name;
};

const board = () =>
  screen
    .getByRole("heading", { name: /^(Most loved|Top rising|Most downloaded|Most recent)$/ })
    .closest("section") as HTMLElement;

const firstMarketButton = () => within(board()).getAllByRole("button", { name: /^Buy / })[0]!;
const nameOf = (label: string | null) =>
  (label ?? "").replace(/^Buy /, "").replace(/ for 100 points$/, "");
const marketDialog = () => document.querySelector(".market-modal") as HTMLElement;

afterEach(() => {
  localStorage.clear();
});

it("asks for Pour Plus before the community board opens", () => {
  localStorage.removeItem("pourPlus");
  render(<App />);
  const rail = document.querySelector("#side") as HTMLElement;
  fireEvent.click(within(rail).getByRole("button", { name: "Community" }));
  expect(screen.getByRole("heading", { name: "Pour Plus" })).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "Community recipes" })).toBeNull();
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

it("shows the steps and ingredients of a community drink for free", () => {
  openCommunityDrink();
  expect(screen.getByRole("heading", { name: "Steps" })).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Ingredients" })).toBeTruthy();
  // No lock card and no cash price in the drink panel.
  const panel = document.querySelector(".panel") as HTMLElement;
  expect(within(panel).queryByText("Recipe locked")).toBeNull();
  expect(within(panel).queryByRole("button", { name: /\$/ })).toBeNull();
});

it("puts a 100-point price on every community recipe, never a cash price", () => {
  openCommunity();
  const buttons = within(board()).getAllByRole("button", { name: /^Buy / });
  expect(buttons).toHaveLength(10);
  for (const button of buttons) {
    const label = button.getAttribute("aria-label") ?? "";
    expect(label).toMatch(/^Buy .+ for 100 points$/);
    expect(button.textContent).toContain("100");
  }
  // No cash price and no old free download button.
  expect(within(board()).queryByRole("button", { name: /\$/ })).toBeNull();
  expect(within(board()).queryByRole("button", { name: /^Download / })).toBeNull();
  // The market explains where the points go.
  expect(screen.getByText(/every recipe costs 100 points, and all 100 go to its maker/i)).toBeTruthy();
});

it("shows the wallet balance from the points already earned", () => {
  localStorage.setItem("pourPoints", "240");
  openCommunity();
  expect(screen.getByLabelText("Your wallet: 240 points")).toBeTruthy();
});

it("opens the market card and shows the cost when the wallet is short", () => {
  localStorage.setItem("pourPoints", "20");
  openCommunity();
  const buy = firstMarketButton();
  const name = nameOf(buy.getAttribute("aria-label"));
  fireEvent.click(buy);

  const dialog = marketDialog();
  expect(dialog).toBeTruthy();
  expect(within(dialog).getByRole("heading", { name })).toBeTruthy();
  expect(within(dialog).getByText("100", { selector: ".market-price" })).toBeTruthy();
  expect(within(dialog).getByText(/You need 80 more points/)).toBeTruthy();
  // No Buy button yet: the card points to the games instead.
  expect(within(dialog).queryByRole("button", { name: "Buy for 100 points" })).toBeNull();

  fireEvent.click(within(dialog).getByRole("button", { name: "Earn points" }));
  expect(document.querySelector(".market-modal")).toBeNull();
  // The games open so points can be earned right away.
  expect(document.querySelector(".together-screen")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Play Casual Pour" })).toBeTruthy();
});

it("buys a community recipe with points and pays its maker", () => {
  localStorage.setItem("pourPoints", "150");
  openCommunity();
  const buy = firstMarketButton();
  const name = nameOf(buy.getAttribute("aria-label"));
  const saved = JSON.parse(localStorage.getItem("pourCloudDrinks") ?? "[]") as {
    id: string;
    name: string;
    by: string;
  }[];
  const recipe = saved.find((entry) => entry.name === name)!;
  fireEvent.click(buy);

  const dialog = marketDialog();
  // The card tells the buyer who gets the points.
  expect(within(dialog).getByText(new RegExp(`All 100 points go to ${recipe.by}`))).toBeTruthy();
  expect(within(dialog).getByText(/You have 150 points/)).toBeTruthy();

  fireEvent.click(within(dialog).getByRole("button", { name: "Buy for 100 points" }));

  // The fun receipt: the recipe is unlocked and the maker got the points.
  expect(within(dialog).getByRole("heading", { name: "Recipe unlocked!" })).toBeTruthy();
  expect(within(dialog).getByText(`${name} is now on your shelf.`)).toBeTruthy();
  expect(within(dialog).getByText(new RegExp(`100 points sent to ${recipe.by}`))).toBeTruthy();

  // The wallet went down by the price, the recipe is bought and kept once.
  expect(localStorage.getItem("pourPoints")).toBe("50");
  expect(JSON.parse(localStorage.getItem("pourBought") ?? "[]")).toContain(recipe.id);
  expect(
    JSON.parse(localStorage.getItem("pourDownloaded") ?? "[]").some(
      (entry: { id?: string }) => entry.id === recipe.id,
    ),
  ).toBe(true);
  expect(localStorage.getItem("pourOwned")).toBeNull();

  // Closing the card shows the wallet and the owned recipe.
  fireEvent.click(within(dialog).getByRole("button", { name: "Keep browsing" }));
  expect(document.querySelector(".market-modal")).toBeNull();
  expect(screen.getByLabelText("Your wallet: 50 points")).toBeTruthy();
  expect(within(board()).getByRole("button", { name: `${name} is in your recipes` })).toBeTruthy();
  // The recipe can no longer be bought, while the others still can.
  expect(within(board()).queryByRole("button", { name: `Buy ${name} for 100 points` })).toBeNull();
  expect(within(board()).getAllByRole("button", { name: /^Buy / }).length).toBeGreaterThan(0);
});
