import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

// Each test starts on a fresh browser, so one test never sees another's bar.
beforeEach(() => {
  localStorage.clear();
});

const renderApp = () =>
  render(<PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);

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

// A guest has no account name, and the name picker is gone: the account owns the name.
it("opens your profile, with no name to choose", () => {
  vi.useFakeTimers();
  renderApp();
  openCommunity();

  fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));
  const page = screen.getByRole("region", { name: "Guest" });
  expect(page).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Pour stats" })).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "Saved drinks" })).toBeNull();
  expect(screen.queryByText("Shared", { selector: "dt" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Choose your name" })).toBeNull();
  expect(screen.queryByLabelText("Display name")).toBeNull();
  // The Earnings section holds the points wallet and where points came from.
  expect(screen.getByRole("heading", { name: "Earnings" })).toBeTruthy();
  expect(screen.getByText("points in your wallet")).toBeTruthy();
  expect(screen.getByText("From games")).toBeTruthy();
  expect(screen.getByText("From recipe sales")).toBeTruthy();
  // Drinks served first, then a heart for likes on your recipes.
  const stats = [...document.querySelectorAll(".profile-stats dt")].map(
    (dt) => dt.getAttribute("aria-label") ?? dt.textContent,
  );
  expect(stats).toEqual(["Drinks served", "Likes on your recipes"]);

  fireEvent.click(screen.getByRole("button", { name: "Done" }));
  expect(screen.queryByRole("region", { name: "Guest" })).toBeNull();
});

it("shows the points wallet and earnings in the profile", () => {
  vi.useFakeTimers();
  localStorage.setItem("pourPoints", "140");
  localStorage.setItem("pourPointsGames", "240");
  localStorage.setItem("pourPointsSales", "0");
  renderApp();
  fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));

  const page = screen.getByRole("region", { name: "Guest" });
  const earnings = within(page).getByRole("heading", { name: "Earnings" }).closest("section")!;
  expect(within(earnings).getByText("140")).toBeTruthy();
  expect(within(earnings).getByText("240")).toBeTruthy();
  expect(within(earnings).getByText("From games")).toBeTruthy();
  expect(within(earnings).getByText("From recipe sales")).toBeTruthy();
});

// The same shortcut works on the other menus, not only on Community.
it("shows the person button on the Recipes menu", () => {
  vi.useFakeTimers();
  renderApp();

  // The book is the first screen, before Community opens.
  fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));
  expect(screen.getByRole("region", { name: "Guest" })).toBeTruthy();
});

it("shows no saved shelf or counter when drinks are bought", () => {
  vi.useFakeTimers();
  localStorage.setItem("pourPlus", "1");
  localStorage.setItem(
    "pourDownloaded",
    JSON.stringify(
      ["Limeade", "Cucumber Rose Water", "Mezcal Orange"].map((name, index) => ({
        id: `shelf-${index}`,
        name,
        ingredients: [],
        totalOz: 4,
        glass: "Highball · 12 oz",
        method: "shake",
      })),
    ),
  );
  renderApp();
  openCommunity();
  fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));

  // Bought drinks live in Recipes now, so the profile has no shelf and no count.
  expect(screen.queryByText("Saved drinks", { selector: "dt" })).toBeNull();
  expect(screen.queryByRole("heading", { name: "Saved drinks" })).toBeNull();
});

it("minimises with the icon and pulls the profile back up", () => {
  vi.useFakeTimers();
  renderApp();
  openCommunity();

  // Closed, the icon offers to open the profile.
  const icon = screen.getByRole("button", { name: "Open your profile" });
  expect(icon.getAttribute("aria-expanded")).toBe("false");
  expect(screen.queryByRole("region", { name: "Guest" })).toBeNull();

  // Open, then the same icon minimises it.
  fireEvent.click(icon);
  expect(screen.getByRole("region", { name: "Guest" })).toBeTruthy();
  const openIcon = screen.getByRole("button", { name: "Minimise your profile", expanded: true });
  expect(openIcon.getAttribute("aria-expanded")).toBe("true");
  fireEvent.click(openIcon);
  expect(screen.queryByRole("region", { name: "Guest" })).toBeNull();

  // And it pulls straight back up, still showing the same profile.
  fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));
  expect(screen.getByRole("region", { name: "Guest" })).toBeTruthy();
});
