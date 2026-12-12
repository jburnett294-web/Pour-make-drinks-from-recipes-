import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PourApp } from "@/components/pour/PourApp";
import { RECIPES } from "@/lib/recipes";

function renderApp() {
  return render(
    <PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />,
  );
}

const railButton = (name: string | RegExp) => screen.getAllByRole("button", { name })[0]!;

// The community shelf: browse other people's mixes and keep the ones you like.
describe("community shelf", () => {
  afterEach(() => {
    vi.useRealTimers();
    window.localStorage?.clear();
  });

  it("shows both sections with their empty states", () => {
    vi.useFakeTimers();
    renderApp();
    // Community is a paid category: take the demo subscription so the click opens it.
    fireEvent.click(railButton(/^Community$/));
    fireEvent.click(railButton(/^Subscribe for/i));
    act(() => {
      vi.advanceTimersByTime(1300);
    });
    fireEvent.click(railButton(/^Community$/));
    act(() => {
      vi.advanceTimersByTime(400);
    });

    const shelf = screen.getByRole("region", { name: /community recipes/i });
    expect(within(shelf).getByRole("heading", { name: /^(Most loved|Most downloaded)$/ })).toBeTruthy();
    // The shelves moved to the profile: Community keeps the board only.
    expect(within(shelf).queryByRole("heading", { name: "Saved drinks" })).toBeNull();
    expect(within(shelf).queryByRole("heading", { name: "Purchased drinks" })).toBeNull();

    // …and the profile holds them, with their empty states.
    fireEvent.click(within(shelf).getByRole("button", { name: "Open your profile" }));
    const profile = screen.getByRole("region", { name: "Guest" });
    expect(within(profile).getByRole("heading", { name: "Saved drinks" })).toBeTruthy();
    expect(within(profile).getByRole("heading", { name: "Purchased drinks" })).toBeTruthy();
    expect(within(profile).getByText(/nothing purchased yet/i)).toBeTruthy();
  });

  it("ranks the community's drinks and moves a hearted one to the top", () => {
    vi.useFakeTimers();
    renderApp();
    fireEvent.click(railButton(/^Community$/));
    fireEvent.click(railButton(/^Subscribe for/i));
    act(() => {
      vi.advanceTimersByTime(1300);
    });
    fireEvent.click(railButton(/^Community$/));
    act(() => {
      vi.advanceTimersByTime(400);
    });

    const shelf = screen.getByRole("region", { name: /community recipes/i });
    // The board opens on the most loved drinks, whatever the other chips say.
    fireEvent.click(within(shelf).getByRole("button", { name: "Most loved" }));
    const board = within(shelf).getByRole("heading", { name: /^(Most loved|Most downloaded)$/ }).closest("section")!;
    const names = within(board).getAllByRole("button", { name: /^(Like|Unlike) / }).map((b) => b.getAttribute("aria-label"));
    expect(names.length).toBeGreaterThan(1);

    // The bottom drink is hearted, so it moves up the board.
    const last = names[names.length - 1]!;
    const lastDrink = last.replace(/^Like /, "");
    fireEvent.click(within(board).getByRole("button", { name: `Like ${lastDrink}` }));
    const after = within(board).getAllByRole("button", { name: /^(Like|Unlike) / }).map((b) => b.getAttribute("aria-label"));
    expect(after).toContain(`Unlike ${lastDrink}`);
    expect(after.indexOf(`Unlike ${lastDrink}`)).toBeLessThan(names.length - 1);
  });

  it("keeps purchased drinks in a scrollable two-drink list with no remove buttons", () => {
    vi.useFakeTimers();
    // The drinks are already bought: a bought drink leaves the board, and the
    // profile holds the ones kept on the shelf.
    const kept = ["Limeade", "Cucumber Rose Water", "Mezcal Orange"].map((name, index) => ({
      id: `shelf-${index}`,
      name,
      ingredients: [],
      totalOz: 4,
      glass: "Highball · 12 oz",
      method: "shake",
    }));
    localStorage.setItem("pourDownloaded", JSON.stringify(kept));
    localStorage.setItem("pourOwned", JSON.stringify(kept.map((drink) => drink.id)));
    renderApp();
    fireEvent.click(railButton(/^Community$/));
    fireEvent.click(railButton(/^Subscribe for/i));
    act(() => {
      vi.advanceTimersByTime(1300);
    });
    fireEvent.click(railButton(/^Community$/));
    act(() => {
      vi.advanceTimersByTime(400);
    });

    const shelf = screen.getByRole("region", { name: /community recipes/i });
    const board = within(shelf).getByRole("heading", { name: /^(Most loved|Most downloaded)$/ }).closest("section")!;
    // The board offers no download button: a drink you can download is already
    // yours, so its row has left the board.
    expect(within(board).queryByRole("button", { name: /^Download / })).toBeNull();

    fireEvent.click(within(shelf).getByRole("button", { name: "Open your profile" }));
    const purchasedSection = screen.getByRole("heading", { name: "Purchased drinks" }).closest("section")!;
    const list = purchasedSection.querySelector("ul.profile-downloaded-list");
    expect(list).toBeTruthy();
    expect(list!.querySelectorAll("li")).toHaveLength(3);

    // A purchase cannot be removed: no bin sits beside any bought drink.
    expect(within(purchasedSection).queryAllByRole("button", { name: /^Remove / })).toHaveLength(0);
    expect(purchasedSection.querySelectorAll(".profile-shelf-remove")).toHaveLength(0);
  });
});
