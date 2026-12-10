import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

const css = readFileSync(resolve(__dirname, "../styles.css"), "utf8");
const profileRule = (() => {
  const at = css.indexOf(".profile-page {");
  return css.slice(at, css.indexOf("}", at) + 1);
})();

it("lays the profile over the board instead of pushing it down", () => {
  // Out of the flow, above the board, with its own scroll.
  expect(profileRule).toContain("position: absolute");
  expect(profileRule).toContain("max-height");
  expect(profileRule).toContain("overflow-y: auto");
});

it("still shows the board underneath when the profile is open", () => {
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
  fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));
  // Both the profile and the ranked board are on the page at once.
  expect(screen.getByRole("region", { name: "Guest" })).toBeTruthy();
  expect(screen.getByRole("heading", { name: /^(Most loved|Most downloaded|Most recent)$/ })).toBeTruthy();
});

it("puts the profile away when the board is tapped", () => {
  vi.useFakeTimers();
  // The first test already bought the subscription, so the board opens at once.
  localStorage.setItem("pourPlus", "1");
  render(<PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  fireEvent.click(screen.getAllByRole("button", { name: /^Community$/ })[0]!);
  act(() => {
    vi.advanceTimersByTime(400);
  });
  fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));
  expect(screen.getByRole("region", { name: "Guest" })).toBeTruthy();

  // A tap on the board, off the panel, closes it.
  fireEvent.pointerDown(screen.getByRole("heading", { name: /^(Most loved|Most downloaded|Most recent)$/ }));
  expect(screen.queryByRole("region", { name: "Guest" })).toBeNull();
});
