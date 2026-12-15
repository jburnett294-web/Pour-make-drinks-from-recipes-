import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PourApp } from "@/components/pour/PourApp";
import { POINTS } from "@/lib/points";
import { seedCommunity } from "./community-fixture";

beforeEach(() => {
  seedCommunity();
});

afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
});

const renderApp = () =>
  render(
    <PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />,
  );

const openTogether = () => {
  fireEvent.click(screen.getAllByRole("button", { name: "Pour Together" })[0]!);
};

const startCasual = () => {
  openTogether();
  fireEvent.click(screen.getByRole("button", { name: "Play casual pour" }));
  fireEvent.click(screen.getByRole("button", { name: "Start pouring" }));
};

const ingredientTiles = () => {
  const group = screen.getByRole("group", { name: "Ingredients" });
  return within(group).getAllByRole("button");
};

// The name of the next ingredient in the recipe card, without its step number.
const nextIngredient = () => {
  const row = document.querySelector(".together-recipe li.next")!.cloneNode(true) as HTMLElement;
  row.querySelectorAll(".together-step, b").forEach((node) => node.remove());
  return (row.textContent ?? "").trim();
};

const tap = (name: string) => {
  const tile = ingredientTiles().find((button) => (button.textContent ?? "").includes(name))!;
  expect(tile).toBeTruthy();
  fireEvent.click(tile);
  act(() => {
    vi.advanceTimersByTime(500);
  });
};

const makeDrink = () => {
  for (let step = 0; step < 4; step += 1) tap(nextIngredient());
};

describe("casual pour", () => {
  it("comes first in the game menu and has no rival and no clock", () => {
    renderApp();
    openTogether();

    const casual = screen.getByRole("button", { name: "Play casual pour" });
    const speed = screen.getByRole("button", { name: "Play Speed Pour" });
    // The casual card comes first in the menu, right above Speed Pour.
    expect(casual.compareDocumentPosition(speed) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // The robot race is gone from the menu.
    expect(screen.queryByText(/robot/i)).toBeNull();

    fireEvent.click(casual);
    expect(document.querySelector(".together-casual-screen")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Casual pour" })).toBeTruthy();
    expect(screen.getByText(/No clock, no pressure, no competition/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Start pouring" }));
    expect(document.querySelector(".together-recipe")).toBeTruthy();
    // No robot, no timer and no opponent glass on the casual table.
    expect(screen.queryByText("Roby")).toBeNull();
    expect(screen.queryByText("Your time")).toBeNull();
    expect(document.querySelectorAll(".together-glass-card").length).toBe(1);
  });

  it("opens Speed Pour inside the app and quitting returns to the game selection screen", () => {
    renderApp();
    openTogether();

    // The Speed Pour card sits beside Casual pour in the game selection menu.
    fireEvent.click(screen.getByRole("button", { name: "Play Speed Pour" }));
    expect(screen.getByRole("button", { name: /Start the shift/ })).toBeTruthy();
    // The standalone fallback still points at the game selection, not the landing page.
    const introExit = screen.getByRole("link", { name: /Exit Speed Pour/ });
    expect(introExit.getAttribute("href")).toBe("/?game=together");
    fireEvent.click(introExit);
    expect(screen.queryByRole("button", { name: /Start the shift/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Play casual pour" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Play Speed Pour" })).toBeTruthy();

    // A live shift asks first; after the forfeit, Exit game lands on the menu again.
    fireEvent.click(screen.getByRole("button", { name: "Play Speed Pour" }));
    fireEvent.click(screen.getByRole("button", { name: /Start the shift/ }));
    fireEvent.click(screen.getByRole("button", { name: "Exit Speed Pour" }));
    expect(screen.getByRole("heading", { name: "Leave the shift?" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /wins by default/ }));
    fireEvent.click(screen.getByRole("link", { name: /Exit game/ }));
    expect(screen.getByRole("button", { name: "Play casual pour" })).toBeTruthy();
  });

  it("earns points for every finished drink, with a bonus for a clean pour", () => {
    vi.useFakeTimers();
    renderApp();
    startCasual();

    makeDrink();

    expect(screen.getByRole("heading", { name: /\w+ is ready!/ })).toBeTruthy();
    // No wrong taps pays the bigger perfect pour reward.
    expect(screen.getByText(new RegExp(`\\+${POINTS["casual-perfect"]} points`))).toBeTruthy();
    expect(screen.getByText(/perfect pour!/)).toBeTruthy();
    expect(localStorage.getItem("pourPoints")).toBe(String(POINTS["casual-perfect"]));
    expect(localStorage.getItem("pourPointsGames")).toBe(String(POINTS["casual-perfect"]));

    // Pour another starts a fresh, empty glass and keeps the session total.
    fireEvent.click(screen.getByRole("button", { name: "Pour another" }));
    expect(document.querySelector(".together-recipe")).toBeTruthy();
    expect(document.querySelectorAll(".together-recipe li.done").length).toBe(0);
    expect(document.querySelector(".together-casual-points strong")?.textContent).toBe(
      String(POINTS["casual-perfect"]),
    );
  });

  it("shows the casual points in the Earnings section of the profile", () => {
    vi.useFakeTimers();
    renderApp();
    startCasual();
    makeDrink();

    // Leave the table: result card, then the menu, then the Recipes book.
    fireEvent.click(document.querySelector(".together-result-back") as HTMLElement);
    fireEvent.click(screen.getByRole("button", { name: "Back to the recipes" }));
    fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));

    const page = screen.getByRole("region", { name: "Guest" });
    const earnings = within(page).getByRole("heading", { name: "Earnings" }).closest("section")!;
    // The wallet holds the points and the breakdown names the games.
    expect(within(earnings).getAllByText(String(POINTS["casual-perfect"])).length).toBe(2);
    expect(within(earnings).getByText("From games")).toBeTruthy();
    expect(within(earnings).getByText("From recipe sales")).toBeTruthy();
  });

  it("costs nothing for a wrong casual tap, but drops the perfect bonus", () => {
    vi.useFakeTimers();
    renderApp();
    startCasual();

    const next = nextIngredient();
    const wrongTile = ingredientTiles().find((button) => !(button.textContent ?? "").includes(next))!;
    fireEvent.click(wrongTile);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText(/No penalty here/)).toBeTruthy();
    // The glass is still empty.
    expect(document.querySelectorAll(".together-recipe li.done").length).toBe(0);

    makeDrink();
    expect(screen.getByText(new RegExp(`\\+${POINTS.casual} points`))).toBeTruthy();
    expect(screen.queryByText(/perfect pour/i)).toBeNull();
    expect(localStorage.getItem("pourPoints")).toBe(String(POINTS.casual));
  });
});
