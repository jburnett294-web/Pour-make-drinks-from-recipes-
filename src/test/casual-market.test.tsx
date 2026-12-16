import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PourApp } from "@/components/pour/PourApp";
import { POINTS } from "@/lib/points";
import { DRINKS, orderWeight } from "@/lib/speed-pour";
import { seedCommunity } from "./community-fixture";

beforeEach(() => {
  seedCommunity();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

const renderApp = () =>
  render(
    <PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />,
  );

// Pick Whiskey Cherry from the weighted order book for the full bar.
const pickWhiskeyCherry = () => {
  const index = DRINKS.findIndex((drink) => drink.id === "whiskey-cherry");
  let before = 0;
  let total = 0;
  DRINKS.forEach((drink, at) => {
    const weight = orderWeight(drink);
    if (at < index) before += weight;
    total += weight;
  });
  vi.spyOn(Math, "random").mockReturnValue((before + orderWeight(DRINKS[index]!) / 2) / total);
};

const openTogether = () => {
  fireEvent.click(screen.getAllByRole("button", { name: "Pour Together" })[0]!);
};

const startCasual = () => {
  openTogether();
  fireEvent.click(screen.getByRole("button", { name: "Play Casual Pour" }));
  fireEvent.click(screen.getByRole("button", { name: "Start pouring" }));
};

const ingredientTiles = () => {
  const group = screen.getByRole("group", { name: "Ingredients" });
  return within(group).getAllByRole("button");
};

// The name of the next ingredient in the recipe card, without its step number.
const nextIngredient = () => {
  const row = document.querySelector(".together-recipe li.next");
  if (!row) return null;
  const copy = row.cloneNode(true) as HTMLElement;
  copy.querySelectorAll(".together-step, b, .together-mult").forEach((node) => node.remove());
  return (copy.textContent ?? "").trim();
};

const tap = (name: string) => {
  const tile = ingredientTiles().find((button) => (button.textContent ?? "").includes(name))!;
  expect(tile).toBeTruthy();
  fireEvent.click(tile);
  act(() => {
    vi.advanceTimersByTime(500);
  });
};

// Follow the ticket until the drink is served. The recipe can ask for the same
// bottle more than once, so the loop reads the next line each time.
const makeDrink = () => {
  let guard = 0;
  while (!document.querySelector(".together-served") && guard < 20) {
    const next = nextIngredient();
    expect(next).toBeTruthy();
    tap(next!);
    guard += 1;
  }
  expect(document.querySelector(".together-served")).toBeTruthy();
};

describe("casual pour", () => {
  it("comes first in the game menu, with room creation moved into Competitive Pour", () => {
    renderApp();
    openTogether();

    const casual = screen.getByRole("button", { name: "Play Casual Pour" });
    const competitive = screen.getByRole("button", { name: "Play Competitive Pour" });
    // The casual card comes first in the menu, right above Competitive Pour.
    expect(casual.compareDocumentPosition(competitive) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Room creation is no longer on the main game menu.
    expect(screen.queryByRole("button", { name: "Create a room" })).toBeNull();
    expect(screen.queryByLabelText("Room code")).toBeNull();

    fireEvent.click(casual);
    expect(document.querySelector(".together-casual-screen")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Casual Pour" })).toBeTruthy();
    expect(screen.getByText(/One minute\. Serve as many drinks/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Start pouring" }));
    expect(document.querySelector(".together-recipe")).toBeTruthy();
    // No robot and no opponent glass on the casual table, but the 60-second clock is there.
    expect(screen.queryByText("Roby")).toBeNull();
    expect(document.querySelector(".together-casual-clock")?.textContent).toContain("1:00");
    expect(screen.getByText("Time left")).toBeTruthy();
    expect(document.querySelectorAll(".together-glass-card").length).toBe(1);
    // Layout order: glass stage, then order ticket, then recipe card, then tiles.
    const glass = document.querySelector(".together-live-glasses")!;
    const ticket = document.querySelector(".together-race-head")!;
    const recipe = document.querySelector(".together-recipe")!;
    const tiles = document.querySelector(".together-tiles")!;
    expect(glass.compareDocumentPosition(ticket) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(ticket.compareDocumentPosition(recipe) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(recipe.compareDocumentPosition(tiles) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByText("Tap them in order.")).toBeNull();
  });

  it("puts the Pour Plus prompt above the full-screen games screen", () => {
    const css = readFileSync(resolve(__dirname, "../styles.css"), "utf8");
    const rule = css.match(/\.pour:has\(\.together-screen\) \.modal\s*\{\s*z-index:\s*(\d+);/);
    expect(rule).toBeTruthy();
    expect(Number(rule![1])).toBeGreaterThan(150);
  });

  it("keeps live-player rooms behind Pour Plus and leaves the robot race free", () => {
    renderApp();
    openTogether();
    fireEvent.click(screen.getByRole("button", { name: "Play Competitive Pour" }));

    // The robot race is single-player, so it stays free.
    expect(screen.getByRole("button", { name: "Race a robot" })).toBeTruthy();
    // Live rooms ask for Pour Plus instead of showing room controls.
    expect(screen.queryByRole("button", { name: "Create a room" })).toBeNull();
    expect(screen.queryByLabelText("Room code")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Unlock live races with Pour Plus" }));
    expect(screen.getByRole("heading", { name: "Pour Plus" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Subscribe for \$1\.99\/mo/ })).toBeTruthy();
  });

  it("opens Competitive Pour with a robot mode and a live-player room mode", () => {
    localStorage.setItem("pourPlus", "1");
    renderApp();
    openTogether();

    fireEvent.click(screen.getByRole("button", { name: "Play Competitive Pour" }));
    expect(screen.getByRole("heading", { name: "Competitive Pour" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Race a robot" })).toBeTruthy();
    expect(screen.getByText("Race a live player")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create a room" })).toBeTruthy();
    expect(screen.getByLabelText("Room code")).toBeTruthy();

    // The robot mode is the renamed bar-rush game.
    fireEvent.click(screen.getByRole("button", { name: "Race a robot" }));
    expect(screen.getByRole("button", { name: /Start the shift/ })).toBeTruthy();
    const introExit = screen.getByRole("link", { name: /Exit Competitive Pour/ });
    expect(introExit.getAttribute("href")).toBe("/?game=together");
    fireEvent.click(introExit);
    expect(screen.queryByRole("button", { name: /Start the shift/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Race a robot" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create a room" })).toBeTruthy();

    // A live shift asks first; after the forfeit, Exit game lands on Competitive Pour.
    fireEvent.click(screen.getByRole("button", { name: "Race a robot" }));
    fireEvent.click(screen.getByRole("button", { name: /Start the shift/ }));
    fireEvent.click(screen.getByRole("button", { name: "Exit Competitive Pour" }));
    expect(screen.getByRole("heading", { name: "Leave the shift?" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /wins by default/ }));
    fireEvent.click(screen.getByRole("link", { name: /Exit game/ }));
    expect(screen.getByRole("button", { name: "Race a robot" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create a room" })).toBeTruthy();
  });

  it("serves random drinks for one minute, then banks the final score", () => {
    vi.useFakeTimers();
    renderApp();
    startCasual();

    const first = document.querySelector(".together-race-head h2")?.textContent;
    makeDrink();

    expect(screen.getByText(/is ready!/)).toBeTruthy();
    expect(screen.getByText(new RegExp(`\\+${POINTS["casual-perfect"]} points`))).toBeTruthy();
    // Points stay on the round score until the clock reaches zero.
    expect(localStorage.getItem("pourPoints")).toBeNull();

    // The next random drink starts by itself and keeps the round total.
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(document.querySelector(".together-served")).toBeNull();
    expect(document.querySelector(".together-recipe")).toBeTruthy();
    expect(document.querySelectorAll(".together-recipe li.done").length).toBe(0);
    expect(document.querySelector(".together-race-head h2")?.textContent).not.toBe(first);
    expect(document.querySelector(".together-casual-points strong")?.textContent).toBe(
      String(POINTS["casual-perfect"]),
    );

    makeDrink();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(document.querySelector(".together-casual-points strong")?.textContent).toBe(
      String(POINTS["casual-perfect"] * 2),
    );

    // One minute ends the round and banks the score once.
    act(() => {
      vi.advanceTimersByTime(61_000);
    });
    expect(screen.getByText("Time's up")).toBeTruthy();
    expect(screen.getByRole("heading", { name: `${POINTS["casual-perfect"] * 2} points` })).toBeTruthy();
    expect(localStorage.getItem("pourPoints")).toBe(String(POINTS["casual-perfect"] * 2));
    expect(localStorage.getItem("pourPointsGames")).toBe(String(POINTS["casual-perfect"] * 2));

    // Play again starts a fresh 60-second round at zero.
    fireEvent.click(screen.getByRole("button", { name: "Play again" }));
    expect(document.querySelector(".together-casual-points strong")?.textContent).toBe("0");
    expect(document.querySelector(".together-casual-clock")?.textContent).toContain("1:00");
  });

  it("shows the casual round points in the Earnings section of the profile", () => {
    vi.useFakeTimers();
    renderApp();
    startCasual();
    makeDrink();
    act(() => {
      vi.advanceTimersByTime(61_000);
    });

    // Leave the table: Quit, then the menu, then the Recipes book.
    fireEvent.click(screen.getByRole("button", { name: "Quit Casual Pour" }));
    fireEvent.click(screen.getByRole("button", { name: "Back to the recipes" }));
    fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));

    const page = screen.getByRole("region", { name: "Guest" });
    const earnings = within(page).getByRole("heading", { name: "Earnings" }).closest("section")!;
    // The wallet holds the points and the breakdown names the games.
    expect(within(earnings).getAllByText(String(POINTS["casual-perfect"])).length).toBe(2);
    expect(within(earnings).getByText("From games")).toBeTruthy();
    expect(within(earnings).getByText("From recipe sales")).toBeTruthy();
  });

  it("charges time and points for a wrong casual tap, and drops the perfect bonus", () => {
    vi.useFakeTimers();
    // Whiskey Cherry is the fifth order book drink: two whiskeys and a cherry.
    pickWhiskeyCherry();
    renderApp();
    startCasual();

    // Build up a score first so the 5-point deduction is visible.
    makeDrink();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(document.querySelector(".together-casual-points strong")?.textContent).toBe(
      String(POINTS["casual-perfect"]),
    );

    const next = nextIngredient();
    const wrongTile = ingredientTiles().find((button) => !(button.textContent ?? "").includes(next!))!;
    fireEvent.click(wrongTile);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText(/Wrong ingredient! -3 seconds and -5 points/)).toBeTruthy();
    // The glass is dumped and the score loses 5 points.
    expect(document.querySelectorAll(".together-recipe li.done").length).toBe(0);
    expect(document.querySelector(".together-casual-points strong")?.textContent).toBe(
      String(POINTS["casual-perfect"] - 5),
    );

    makeDrink();
    expect(screen.getByText(new RegExp(`\\+${POINTS.casual} points`))).toBeTruthy();
    expect(screen.queryByText(/perfect pour/i)).toBeNull();
    expect(localStorage.getItem("pourPoints")).toBeNull();
    act(() => {
      vi.advanceTimersByTime(61_000);
    });
    expect(localStorage.getItem("pourPoints")).toBe(String(POINTS["casual-perfect"] - 5 + POINTS.casual));
  });

  it("counts an overpour as a mistake and dumps the glass", () => {
    vi.useFakeTimers();
    pickWhiskeyCherry();
    renderApp();
    startCasual();

    const whiskey = () =>
      ingredientTiles().find((button) => (button.textContent ?? "").includes("Whiskey"))!;
    tap("Whiskey");
    tap("Whiskey");
    expect(whiskey().classList.contains("done")).toBe(true);
    // Tapping the finished bottle again is an overpour, not a disabled tap.
    expect(whiskey().hasAttribute("disabled")).toBe(false);
    tap("Whiskey");
    expect(screen.getByText(/Overpour! -3 seconds and -5 points/)).toBeTruthy();
    expect(document.querySelectorAll(".together-recipe li.done").length).toBe(0);
    expect(document.querySelector(".together-casual-clock")?.textContent).toContain("0:56");
  });

  it("counts serving early as an underpour mistake", () => {
    vi.useFakeTimers();
    pickWhiskeyCherry();
    renderApp();
    startCasual();

    tap("Whiskey");
    expect(document.querySelectorAll(".together-recipe li.done").length).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: "Serve early" }));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(screen.getByText(/Underpour! -3 seconds and -5 points/)).toBeTruthy();
    expect(document.querySelectorAll(".together-recipe li.done").length).toBe(0);
    expect(document.querySelector(".together-casual-clock")?.textContent).toContain("0:57");
  });

  it("keeps a repeated bottle live until its second tap", () => {
    vi.useFakeTimers();
    // Whiskey Cherry is the fifth order book drink: two whiskeys and a cherry.
    pickWhiskeyCherry();
    renderApp();
    startCasual();

    expect(screen.getByRole("heading", { name: "Whiskey Cherry" })).toBeTruthy();
    const whiskey = () =>
      ingredientTiles().find((button) => (button.textContent ?? "").includes("Whiskey"))!;
    expect(whiskey().textContent).toContain("×2");

    fireEvent.click(whiskey());
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(whiskey().hasAttribute("disabled")).toBe(false);
    expect(whiskey().textContent).toContain("1/2");

    fireEvent.click(whiskey());
    act(() => {
      vi.advanceTimersByTime(500);
    });
    // The bottle is done and dimmed, but still tappable for an overpour mistake.
    expect(whiskey().classList.contains("done")).toBe(true);
    expect(whiskey().hasAttribute("disabled")).toBe(false);
  });
});
