import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PourApp } from "@/components/pour/PourApp";
import { seedCommunity } from "./community-fixture";

function renderApp() {
  return render(
    <PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />,
  );
}

const railButton = (name: string | RegExp) => screen.getAllByRole("button", { name })[0]!;

// Community is part of Pour Plus, so these tests start with the unlock saved.
const openCommunity = () => {
  fireEvent.click(railButton(/^Community$/));
  act(() => {
    vi.advanceTimersByTime(400);
  });
};

// The community shelf: browse other people's mixes and keep the ones you like.
describe("community shelf", () => {
  beforeEach(() => {
    seedCommunity();
    window.localStorage.setItem("pourPlus", "1");
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage?.clear();
  });

  it("keeps the board on Community, with no saved shelf in the profile", () => {
    vi.useFakeTimers();
    renderApp();
    openCommunity();

    const shelf = screen.getByRole("region", { name: /community recipes/i });
    expect(within(shelf).getByRole("heading", { name: /^(Most loved|Most recent)$/ })).toBeTruthy();
    // The board holds no shelves, and neither does the profile.
    expect(within(shelf).queryByRole("heading", { name: "Saved drinks" })).toBeNull();
    expect(within(shelf).queryByRole("heading", { name: "Drinks served" })).toBeNull();

    // …and the profile keeps only your pours.
    fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));
    const profile = screen.getByRole("region", { name: "Guest" });
    expect(within(profile).queryByRole("heading", { name: "Saved drinks" })).toBeNull();
    expect(within(profile).queryByRole("heading", { name: "Drinks served" })).toBeNull();
    expect(within(profile).queryByRole("heading", { name: "Your shared drinks" })).toBeNull();
  });

  it("ranks the community's drinks and keeps a guest's heart", () => {
    vi.useFakeTimers();
    renderApp();
    openCommunity();

    const shelf = screen.getByRole("region", { name: /community recipes/i });
    // The board opens on the most loved drinks, whatever the other chips say.
    fireEvent.click(within(shelf).getByRole("button", { name: "Most loved" }));
    const board = within(shelf).getByRole("heading", { name: /^(Most loved|Most recent)$/ }).closest("section")!;
    const names = within(board).getAllByRole("button", { name: /^(Like|Unlike) / }).map((b) => b.getAttribute("aria-label"));
    expect(names.length).toBeGreaterThan(1);

    // The bottom drink is hearted, and a guest keeps that in this browser.
    const last = names[names.length - 1]!;
    const lastDrink = last.replace(/^Like /, "");
    const idOf = (name: string) => {
      const saved = JSON.parse(localStorage.getItem("pourCloudDrinks") ?? "[]") as {
        id: string;
        name: string;
      }[];
      return saved.find((entry) => entry.name === name)?.id;
    };
    act(() => {
      fireEvent.click(within(board).getByRole("button", { name: `Like ${lastDrink}` }));
    });
    const after = within(board).getAllByRole("button", { name: /^(Like|Unlike) / }).map((b) => b.getAttribute("aria-label"));
    expect(after).toContain(`Unlike ${lastDrink}`);
    // A guest keeps the heart in this browser only.
    expect(JSON.parse(localStorage.getItem("pourLiked") ?? "[]")).toContain(idOf(lastDrink));
  });

  it("keeps every shared drink on the board with its points price and no cash price", () => {
    vi.useFakeTimers();
    // A drink kept in an earlier visit is already in this browser's downloads.
    const kept = ["Limeade", "Cucumber Rose Water", "Mezcal Orange"].map((name, index) => ({
      id: `shelf-${index}`,
      name,
      ingredients: [],
      totalOz: 4,
      glass: "Highball · 12 oz",
      method: "shake",
    }));
    localStorage.setItem("pourDownloaded", JSON.stringify(kept));
    renderApp();
    openCommunity();

    const shelf = screen.getByRole("region", { name: /community recipes/i });
    const board = within(shelf).getByRole("heading", { name: /^(Most loved|Most recent)$/ }).closest("section")!;
    // Every shared drink stays on the board, with a 100-point price button and no cash price.
    expect(within(board).getAllByRole("button", { name: /^Buy .+ for 100 points$/ }).length).toBeGreaterThan(0);
    expect(within(board).queryByRole("button", { name: /\$/ })).toBeNull();
    expect(within(board).queryByRole("button", { name: /^Download / })).toBeNull();

    // The profile keeps its wallet under Earnings, and no old shop counters.
    fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));
    expect(screen.getByRole("heading", { name: "Earnings" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Purchased drinks" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Drinks served" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Your shared drinks" })).toBeNull();
  });
});
