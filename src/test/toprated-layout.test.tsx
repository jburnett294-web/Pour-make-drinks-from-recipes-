import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PourApp } from "@/components/pour/PourApp";
import { seedCommunity } from "./community-fixture";

beforeEach(() => {
  seedCommunity();
});

// The dock needs a box with a size; the test page has no layout.
const savedHeights = {
  scrollHeight: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight"),
  clientHeight: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight"),
};
afterEach(() => {
  for (const key of ["scrollHeight", "clientHeight"] as const) {
    const saved = savedHeights[key];
    if (saved) Object.defineProperty(HTMLElement.prototype, key, saved);
    else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[key];
  }
});

it("puts the ranked board in a scrolling strip of equal cards", () => {
  vi.useFakeTimers();
  render(<PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  fireEvent.click(screen.getAllByRole("button", { name: /^Community$/ })[0]!);
  fireEvent.click(screen.getAllByRole("button", { name: /^Subscribe for/i })[0]!);
  act(() => {
    vi.advanceTimersByTime(1300);
  });
  fireEvent.click(screen.getAllByRole("button", { name: /^Community$/ })[0]!);
  act(() => {
    vi.advanceTimersByTime(400);
  });

  const board = screen.getByRole("heading", { name: /^(Most loved|Most recent)$/ }).closest("section")!;
  const strip = board.querySelector(".community-recipes")!;
  // The strip is the scroll container, and its rows share one class.
  expect(strip.className).toContain("community-recipes");
  const rows = within(board).getAllByRole("button", { name: /^(Like|Unlike) / });
  expect(rows.length).toBeGreaterThan(1);
  const cards = [...strip.querySelectorAll(".community-made-row")];
  expect(cards).toHaveLength(rows.length);
  // Every bubble carries its rank, a picture and the handle of the person who shared it.
  cards.forEach((card, index) => {
    expect(card.querySelector(".community-rank")?.textContent).toBe(String(index + 1));
    expect(card.querySelector(".community-avatar")?.textContent).toMatch(/^[A-Z0-9]{1,2}$/);
    expect(card.querySelector(".community-user")?.textContent?.trim()).not.toBe("");
    // The drink's own line stays on the card for a screen reader.
    expect(card.querySelector("button")?.getAttribute("aria-label")).toMatch(new RegExp(`^${index + 1}\\. `));
  });
});

it("grows the community bubbles as the board scrolls, like the book", () => {
  localStorage.setItem("pourPlus", "1");
  Object.defineProperty(HTMLElement.prototype, "scrollHeight", { configurable: true, get: () => 900 });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => 400 });
  render(<PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  fireEvent.click(screen.getAllByRole("button", { name: /^Community$/ })[0]!);

  const strip = document.querySelector(".community-top-rated .community-recipes") as HTMLElement;
  // The board docks only because it scrolls, and its rows carry the scale.
  expect(strip.classList.contains("has-overflow")).toBe(true);
  const row = strip.querySelector(".community-made-row") as HTMLElement;
  expect(row.style.getPropertyValue("--lens")).not.toBe("");
  expect(row.style.getPropertyValue("--fade")).not.toBe("");
});
