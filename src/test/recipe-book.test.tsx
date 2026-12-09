import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PourApp } from "@/components/pour/PourApp";

function renderApp(overrides: { onPick?: (id: string) => void; onFilter?: (id: string) => void } = {}) {
  return render(
    <PourApp
      drinkId=""
      filter="all"
      onPick={overrides.onPick ?? (() => {})}
      onHome={() => {}}
      onFilter={overrides.onFilter ?? (() => {})}
    />,
  );
}

// The recipe book is the playground's own screen now: it shows in the playground's
// window, starts on the home page, and its back button returns to the playground.
describe("recipe book screen", () => {
  it("opens in the playground window on the home page", () => {
    renderApp();
    expect(screen.getByRole("heading", { name: /recipes/i })).toBeTruthy();
    expect(document.querySelector(".all-drinks-inline")).toBeTruthy();
    expect(document.querySelector(".all-drinks-screen")).toBeNull();
  });

  it("goes back to the playground from its back button", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: /back to the pour playground/i }));
    expect(screen.getByRole("heading", { name: /build a custom drink/i })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /recipes/i })).toBeNull();
  });

  it("opens a recipe from the book", () => {
    const picked: string[] = [];
    renderApp({ onPick: (id) => picked.push(id) });
    fireEvent.click(screen.getByRole("button", { name: "Dirty Cherry Cola" }));
    expect(picked).toEqual(["dirtycherrycola"]);
  });
});
