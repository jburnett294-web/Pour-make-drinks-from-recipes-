import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { PourApp } from "@/components/pour/PourApp";
import { seedCommunity } from "./community-fixture";

beforeEach(() => {
  seedCommunity();
  // Community is part of Pour Plus, so these tests start with the unlock saved.
  localStorage.setItem("pourPlus", "1");
});

// Rendering a hundred drinks is slow, and slower still when the whole suite runs.
const SLOW = { timeout: 90000 };

// Community is part of Pour Plus, so one tap opens the board with the unlock saved.
const openCommunity = () => {
  fireEvent.click(screen.getAllByRole("button", { name: /^Community$/ })[0]!);
  act(() => {
    vi.advanceTimersByTime(400);
  });
};

const boardNames = () => {
  const board = screen.getByRole("heading", { name: /^(Most loved|Top rising|Most downloaded|Most recent)$/ }).closest("section")!;
  // The board scrolls, so the order of the rows is what these tests read.
  return Array.from(board.querySelectorAll("button[aria-label^='Like '], button[aria-label^='Unlike ']"))
    .map((b) => (b.getAttribute("aria-label") ?? "").replace(/^(Like|Unlike) /, ""));
};

const board = () => screen.getByRole("heading", { name: /^(Most loved|Top rising|Most downloaded|Most recent)$/ }).closest("section")!;

const showAll = () => {
  // The board opens with ten; ask for the rest so a whole ranking can be compared.
  for (let click = 0; click < 12; click += 1) {
    const more = screen.queryByRole("button", { name: /^Show more$/ });
    if (!more) break;
    fireEvent.click(more);
  }
};

it("opens on the most loved drinks and switches to most recent", SLOW, () => {
  vi.useFakeTimers();
  render(<PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  openCommunity();

  // Most loved is the default, and it is the heart ranking.
  const loved = screen.getByRole("button", { name: "Most loved" });
  const rising = screen.getByRole("button", { name: "Top rising" });
  const downloaded = screen.getByRole("button", { name: "Most downloaded" });
  const recent = screen.getByRole("button", { name: "Most recent" });
  expect(loved.getAttribute("aria-pressed")).toBe("true");
  expect(rising.getAttribute("aria-pressed")).toBe("false");
  expect(downloaded.getAttribute("aria-pressed")).toBe("false");
  expect(recent.getAttribute("aria-pressed")).toBe("false");
  expect(screen.getByRole("heading", { name: "Most loved" })).toBeTruthy();
  showAll();
  showAll();
  const byLoved = boardNames();
  expect(byLoved).toHaveLength(100);
  expect(byLoved).toEqual(
    within(board()).getAllByRole("button", { name: /^Like / }).map((b) => (b.getAttribute("aria-label") ?? "").slice(5)),
  );

  // A heart lifts a drink above the drinks it was level with.
  const lastLoved = byLoved[byLoved.length - 1]!;
  fireEvent.click(within(board()).getByRole("button", { name: `Like ${lastLoved}` }));
  const afterHeart = boardNames();
  const movedTo = afterHeart.indexOf(lastLoved);
  expect(movedTo).toBeLessThan(byLoved.indexOf(lastLoved));
  expect(movedTo).toBeLessThan(byLoved.length);

  // Most recent is a different order of the same hundred.
  fireEvent.click(recent);
  expect(recent.getAttribute("aria-pressed")).toBe("true");
  expect(loved.getAttribute("aria-pressed")).toBe("false");
  expect(screen.getByRole("heading", { name: "Most recent" })).toBeTruthy();
  showAll();
  const byRecent = boardNames();
  expect(byRecent).toHaveLength(100);
  expect(byRecent).not.toEqual(afterHeart);
  expect(new Set(byRecent)).toEqual(new Set(afterHeart));
});

it("ranks top rising by hearts against how new a drink is", SLOW, () => {
  vi.useFakeTimers();
  render(<PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  openCommunity();

  const rising = screen.getByRole("button", { name: "Top rising" });
  fireEvent.click(rising);
  expect(rising.getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("heading", { name: "Top rising" })).toBeTruthy();
  showAll();
  const byRising = boardNames();
  expect(byRising).toHaveLength(100);

  // The same hearts weighed against age give a different order.
  fireEvent.click(screen.getByRole("button", { name: "Most loved" }));
  showAll();
  expect(byRising).not.toEqual(boardNames());
});

it("ranks most downloaded by how many people kept a drink", SLOW, () => {
  vi.useFakeTimers();
  render(<PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  openCommunity();

  const downloaded = screen.getByRole("button", { name: "Most downloaded" });
  fireEvent.click(downloaded);
  expect(downloaded.getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("heading", { name: "Most downloaded" })).toBeTruthy();

  // Each card shows how many people kept the drink, and the counts run high to low.
  const counts = within(board())
    .getAllByText(/ kept$/)
    .map((el) => Number((el.textContent ?? "").match(/(\d+) kept/)?.[1] ?? "0"));
  expect(counts.length).toBe(10);
  expect([...counts].sort((a, b) => b - a)).toEqual(counts);
});

it("keeps a drink bought in an older build on the board, priced in points", SLOW, () => {
  vi.useFakeTimers();
  // An old cash purchase gives nothing now: the recipe stays in the market for points.
  localStorage.setItem("pourOwned", JSON.stringify(["aloeveralimeade7"]));
  render(<PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  openCommunity();
  showAll();
  expect(within(board()).getByRole("button", { name: /Limeade, shared by/ })).toBeTruthy();
  expect(within(board()).getByRole("button", { name: "Buy Limeade for 100 points" })).toBeTruthy();
  expect(within(board()).queryByRole("button", { name: /^Download / })).toBeNull();
});

it("opens holding ten and adds twenty-five each time Show more is tapped", SLOW, () => {
  vi.useFakeTimers();
  render(<PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  openCommunity();

  expect(boardNames()).toHaveLength(10);
  const more = screen.getByRole("button", { name: "Show more" });
  fireEvent.click(more);
  expect(boardNames()).toHaveLength(35);
  // A different ranking starts again from ten.
  fireEvent.click(screen.getByRole("button", { name: "Most recent" }));
  expect(boardNames()).toHaveLength(10);
});
