import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

// Each test starts on a fresh browser, so a name saved by one does not reach the next.
beforeEach(() => {
  localStorage.clear();
});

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

it("opens a profile page from the person button on the Community heading", () => {
  vi.useFakeTimers();
  render(<PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  openCommunity();

  fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));
  const page = screen.getByRole("region", { name: "Guest" });
  expect(page).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Your pours" })).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Saved drinks" })).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Downloaded drinks" })).toBeTruthy();

  // The name can be changed, and the page closes again.
  fireEvent.click(screen.getByRole("button", { name: "Edit name" }));
  fireEvent.change(screen.getByLabelText("Display name"), { target: { value: "Jeremy" } });
  fireEvent.click(screen.getByRole("button", { name: "Save name" }));
  expect(screen.getByRole("heading", { name: "Jeremy" })).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Done" }));
  expect(screen.queryByRole("region", { name: "Jeremy" })).toBeNull();
});

it("minimises with the icon and pulls the profile back up", () => {
  vi.useFakeTimers();
  render(<PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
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
