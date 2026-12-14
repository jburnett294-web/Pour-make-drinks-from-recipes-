import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { PourApp } from "@/components/pour/PourApp";
import { seedCommunity } from "./community-fixture";

beforeEach(() => {
  seedCommunity();
});

const railButton = (name: string | RegExp) => screen.getAllByRole("button", { name })[0]!;

const openCommunity = () => {
  fireEvent.click(railButton(/^Community$/));
  const subscribe = screen.queryAllByRole("button", { name: /^Subscribe for/i })[0];
  if (subscribe) {
    fireEvent.click(subscribe);
    act(() => {
      vi.advanceTimersByTime(1300);
    });
    fireEvent.click(railButton(/^Community$/));
  }
  act(() => {
    vi.advanceTimersByTime(400);
  });
};

afterEach(() => {
  vi.useRealTimers();
  window.localStorage?.clear();
});

// Open a shared drink and its maker card. The demo subscription is already on.
const openMaker = async () => {
  window.localStorage?.setItem("pourPlus", "1");
  render(
    <PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />,
  );
  fireEvent.click(railButton(/^Community$/));
  await screen.findByRole("heading", { name: "Community recipes" });
  const board = screen
    .getByRole("heading", { name: /^(Most loved|Top rising|Most downloaded|Most recent)$/ })
    .closest("section")!;
  fireEvent.click(within(board).getAllByRole("button", { name: /, shared by @/ })[0]!);
  const maker = await screen.findByRole("button", { name: /^@/ });
  const handle = maker.textContent!;
  fireEvent.click(maker);
  return { dialog: screen.getByRole("dialog", { name: handle }), handle };
};

// A shared drink can be hearted on its own page, and its maker has a profile.
it("hearts a shared drink and opens the maker's profile from the drink page", () => {
  vi.useFakeTimers();
  render(
    <PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />,
  );
  openCommunity();

  const board = screen
    .getByRole("heading", { name: /^(Most loved|Top rising|Most downloaded|Most recent)$/ })
    .closest("section")!;
  const card = within(board).getAllByRole("button", { name: /, shared by @/ })[0]!;
  const label = card.getAttribute("aria-label") ?? "";
  const name = label.replace(/^\d+\. /, "").split(", shared by ")[0]!;
  const handle = label.match(/shared by (@[^.]+)/)?.[1]!;

  fireEvent.click(card);
  act(() => {
    vi.advanceTimersByTime(400);
  });

  // The heart sits beside the serving controls and remembers the tap.
  fireEvent.click(screen.getByRole("button", { name: `Like ${name}` }));
  expect(screen.getByRole("button", { name: `Unlike ${name}` })).toBeTruthy();

  // The maker's handle is a link to a read-only profile with their numbers.
  fireEvent.click(screen.getByRole("button", { name: handle }));
  const dialog = screen.getByRole("dialog", { name: handle });
  expect(within(dialog).getByText("Community maker")).toBeTruthy();
  expect(within(dialog).getByText("Hearts")).toBeTruthy();
  expect(within(dialog).getByText("Downloads")).toBeTruthy();
  expect(within(dialog).getByRole("heading", { name: "Their drinks" })).toBeTruthy();
  expect(document.activeElement).toBe(
    within(dialog).getByRole("button", { name: "Close maker profile" }),
  );

  // One of their drinks opens from the profile and closes the card.
  fireEvent.click(within(dialog).getByTitle(`Open ${name}`));
  expect(screen.queryByRole("dialog", { name: handle })).toBeNull();
});

it("closes the maker card with Escape", async () => {
  const { handle } = await openMaker();
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("dialog", { name: handle })).toBeNull();
});

it("uses the phone back step to close the maker card, not the community board", async () => {
  const { handle } = await openMaker();
  window.history.back();
  await waitFor(() => {
    expect(screen.queryByRole("dialog", { name: handle })).toBeNull();
  });
  // The drink stays open underneath.
  expect(screen.getByRole("button", { name: /^(Like|Unlike) / })).toBeTruthy();
});
