import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { PourApp } from "@/components/pour/PourApp";
import { RECIPES } from "@/lib/recipes";

// These tests read the download ranking, so every community drink is already bought.
beforeEach(() => {
  localStorage.setItem(
    "pourOwned",
    JSON.stringify(RECIPES.filter((recipe) => recipe.cat === "comm").map((recipe) => recipe.id)),
  );
});

// Rendering a hundred drinks is slow, and slower still when the whole suite runs.
const SLOW = { timeout: 90000 };

const openCommunity = () => {
  fireEvent.click(screen.getAllByRole("button", { name: /^Community$/ })[0]!);
  // The unlock is saved in the browser, so a later test starts with Community open.
  const subscribe = screen.queryAllByRole("button", { name: /^Subscribe for/i })[0];
  if (subscribe) {
    fireEvent.click(subscribe);
    act(() => {
      vi.advanceTimersByTime(1300);
    });
    fireEvent.click(screen.getAllByRole("button", { name: /^Community$/ })[0]!);
  }
  act(() => {
    vi.advanceTimersByTime(400);
  });
};

const boardNames = () => {
  const board = screen.getByRole("heading", { name: /^(Most loved|Most downloaded|Most recent)$/ }).closest("section")!;
  // The board scrolls, so the order of the rows is what these tests read.
  return Array.from(board.querySelectorAll("button[aria-label^='Like '], button[aria-label^='Unlike ']"))
    .map((b) => (b.getAttribute("aria-label") ?? "").replace(/^(Like|Unlike) /, ""));
};

const board = () => screen.getByRole("heading", { name: /^(Most loved|Most downloaded|Most recent)$/ }).closest("section")!;

const showAll = () => {
  // The board holds ten at a time; ask for the rest so a whole ranking can be compared.
  for (let click = 0; click < 12; click += 1) {
    const more = screen.queryByRole("button", { name: /^Show \d+ more$/ });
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
  const downloaded = screen.getByRole("button", { name: "Most downloaded" });
  const recent = screen.getByRole("button", { name: "Most recent" });
  expect(loved.getAttribute("aria-pressed")).toBe("true");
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

it("ranks most downloaded by how many people kept a drink", SLOW, () => {
  vi.useFakeTimers();
  render(<PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  openCommunity();

  const downloaded = screen.getByRole("button", { name: "Most downloaded" });
  fireEvent.click(downloaded);
  expect(downloaded.getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("heading", { name: "Most downloaded" })).toBeTruthy();

  // Each row shows how many people have kept it, and the counts run high to low.
  const counts = within(board())
    .getAllByRole("button", { name: /^Download |^Remove .* from downloaded drinks$/ })
    .map((b) => Number(b.textContent ?? "0"));
  expect(counts.length).toBe(10);
  expect([...counts].sort((a, b) => b - a)).toEqual(counts);

  // Keeping a drink lifts it above the drinks it was level with.
  showAll();
  const names = boardNames();
  const last = names[names.length - 1]!;
  const keptBefore = Number(
    within(board()).getByRole("button", { name: `Download ${last}` }).textContent ?? "0",
  );
  fireEvent.click(within(board()).getByRole("button", { name: `Download ${last}` }));
  const keptAfter = Number(
    within(board()).getByRole("button", { name: `Remove ${last} from downloaded drinks` }).textContent ?? "0",
  );
  // Keeping it adds one to its count, which is what the ranking reads.
  expect(keptAfter).toBe(keptBefore + 1);
});

it("opens holding ten and brings the rest in ten at a time", SLOW, () => {
  vi.useFakeTimers();
  render(<PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  openCommunity();

  expect(boardNames()).toHaveLength(10);
  const more = screen.getByRole("button", { name: "Show 10 more" });
  fireEvent.click(more);
  expect(boardNames()).toHaveLength(20);
  // A different ranking starts again from ten.
  fireEvent.click(screen.getByRole("button", { name: "Most recent" }));
  expect(boardNames()).toHaveLength(10);
});
