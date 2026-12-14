import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, expect, it, vi } from "vitest";

import { PourApp } from "@/components/pour/PourApp";
import { seedCommunity } from "./community-fixture";

beforeEach(() => {
  seedCommunity();
});

// A drink opened from Community goes back to Community, so the rail's own
// Community chip becomes the back arrow.

function App() {
  const [drink, setDrink] = useState("");
  return (
    <PourApp
      drinkId={drink}
      filter="comm"
      onPick={setDrink}
      onHome={() => setDrink("")}
      onFilter={() => {}}
    />
  );
}

const rail = () => document.querySelector("#side") as HTMLElement;

const openCommunityDrink = () => {
  localStorage.setItem("pourPlus", "1");
  render(<App />);
  // Open Community from the rail, then pick a drink from its board.
  fireEvent.click(within(rail()).getByRole("button", { name: "Community" }));
  expect(document.querySelector(".pour.frame-open .community-screen")).toBeTruthy();
  const card = document.querySelector<HTMLElement>(
    '.community-recipes button[aria-label*=", shared by @"]',
  );
  fireEvent.click(card!);
};

it("turns the rail's Community chip into a back arrow", async () => {
  openCommunityDrink();
  // Community fades out before the drink screen takes over.
  const back = await waitFor(() =>
    within(rail()).getByRole("button", { name: "Back to Community" }),
  );
  // The drink screen pins itself to the phone frame too.
  expect(document.querySelector(".pour.drink-open")).toBeTruthy();
  // The arrow sits in the Community chip's place.
  const paths = Array.from(back.querySelectorAll("svg path"));
  // The arrow comes first; the chip's lock mark may follow it.
  expect(paths.slice(0, 2).map((path) => path.getAttribute("d"))).toEqual([
    "M19 12H5",
    "m11 18-6-6 6-6",
  ]);
  // The recipes chip stays a book: this drink did not come from the book.
  expect(within(rail()).queryByRole("button", { name: "Back to the recipes" })).toBeNull();
});

it("starts the board again at ten drinks after a trip to another screen", async () => {
  localStorage.setItem("pourPlus", "1");
  render(<App />);
  fireEvent.click(within(rail()).getByRole("button", { name: "Community" }));
  const rows = () => document.querySelectorAll(".community-top-rated .community-made-row").length;
  expect(rows()).toBe(10);
  fireEvent.click(screen.getByRole("button", { name: "Show more" }));
  expect(rows()).toBe(35);

  fireEvent.click(within(rail()).getByRole("button", { name: "Pour Playground" }));
  await waitFor(() => expect(document.querySelector(".community-screen")).toBeNull());
  fireEvent.click(within(rail()).getByRole("button", { name: "Community" }));
  expect(rows()).toBe(10);
});

it("keeps the book open when the reader switches back before the fade ends", () => {
  vi.useFakeTimers();
  localStorage.setItem("pourPlus", "1");
  render(<App />);
  const railButton = (name: string) => within(rail()).getByRole("button", { name });

  // Community, then the book, then Community again while the book is still fading.
  fireEvent.click(railButton("Community"));
  act(() => {
    vi.advanceTimersByTime(400);
  });
  fireEvent.click(railButton("All drinks"));
  act(() => {
    vi.advanceTimersByTime(120);
  });
  fireEvent.click(railButton("Community"));
  act(() => {
    vi.advanceTimersByTime(120);
  });
  fireEvent.click(railButton("All drinks"));
  act(() => {
    vi.advanceTimersByTime(800);
  });

  // The book is the screen on show: no late timer may drop back to the playground.
  expect(document.querySelector(".all-drinks-inline")).toBeTruthy();
  expect(document.querySelector(".custom-inline")).toBeNull();
  vi.useRealTimers();
});

it("takes the arrow back to Community", async () => {
  openCommunityDrink();
  const back = await waitFor(() =>
    within(rail()).getByRole("button", { name: "Back to Community" }),
  );
  fireEvent.click(back);
  expect(document.querySelector(".community-screen")).toBeTruthy();
  expect(document.querySelector(".pour.frame-open .community-screen")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Back to Community" })).toBeNull();
});
