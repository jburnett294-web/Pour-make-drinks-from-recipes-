import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PourApp } from "@/components/pour/PourApp";

function renderApp(overrides: { drinkId?: string; filter?: string } = {}) {
  return render(
    <PourApp
      drinkId={overrides.drinkId ?? ""}
      filter={overrides.filter ?? "all"}
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
    />,
  );
}

afterEach(() => {
  vi.useRealTimers();
  window.localStorage?.clear();
});

// The book's category bubbles carry the same names as the rail, so read the rail itself.
const rail = () => document.querySelector("#side") as HTMLElement;
const railButton = (name: string | RegExp) => within(rail()).getAllByRole("button", { name })[0]!;

// Exactly one thing in the rail is marked at a time: the screen you are on.
describe("rail selection", () => {
  it("marks only All drinks on the book screen", () => {
    renderApp();
    expect(railButton(/^All drinks$/)).toHaveAttribute("aria-pressed", "true");
    expect(railButton(/^Community$/)).toHaveAttribute("aria-pressed", "false");
    expect(railButton("Pour Playground")).toHaveAttribute("aria-pressed", "false");
  });

  it("marks only the playground on its screen", () => {
    renderApp();
    fireEvent.click(railButton("Pour Playground"));
    expect(railButton("Pour Playground")).toHaveAttribute("aria-pressed", "true");
    expect(railButton(/^All drinks$/)).toHaveAttribute("aria-pressed", "false");
    expect(railButton(/^Community$/)).toHaveAttribute("aria-pressed", "false");
  });

  it("marks only Community on its screen, and the playground is not left behind", () => {
    vi.useFakeTimers();
    renderApp();
    // Community is a paid category: take the demo subscription so the click opens it.
    fireEvent.click(railButton(/^Community$/));
    fireEvent.click(screen.getAllByRole("button", { name: /^Subscribe for/i })[0]!);
    act(() => {
      vi.advanceTimersByTime(1300);
    });
    fireEvent.click(railButton(/^Community$/));
    // The book fades out first, then Community fades in.
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(railButton(/^Community$/)).toHaveAttribute("aria-pressed", "true");
    expect(railButton(/^All drinks$/)).toHaveAttribute("aria-pressed", "false");
    expect(railButton("Pour Playground")).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("heading", { name: /build a custom drink/i })).toBeNull();
  });
});
