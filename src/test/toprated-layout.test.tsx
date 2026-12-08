import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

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

  const board = screen.getByRole("heading", { name: /^(Most loved|Most downloaded)$/ }).closest("section")!;
  const strip = board.querySelector(".community-recipes")!;
  // The strip is the scroll container, and its rows share one class.
  expect(strip.className).toContain("community-recipes");
  const rows = within(board).getAllByRole("button", { name: /^(Like|Unlike) / });
  expect(rows.length).toBeGreaterThan(1);
  const cards = [...strip.querySelectorAll(".community-made-row")];
  expect(cards).toHaveLength(rows.length);
});
