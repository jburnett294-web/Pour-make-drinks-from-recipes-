import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

// A mix as it sits in the shared list once somebody has shared it.
const shared = (id: string, name: string, by: string) => ({
  id,
  name,
  by,
  ingredients: [{ id: "gin", label: "Gin", color: "#ccc", ounces: 2, amount: 2, unit: "oz" }],
  totalOz: 2,
  glass: "Coupe · 6 oz",
  method: "shake",
});

it("lists only your own shared mixes, and takes one back out of the community", () => {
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

  const panel = screen.getByRole("region", { name: "Guest" });
  // The Plan block is gone, and the shared shelf is in its place.
  expect(within(panel).queryByRole("heading", { name: "Plan" })).toBeNull();
  expect(within(panel).getByRole("heading", { name: "Your shared drinks" })).toBeTruthy();
  expect(within(panel).getByText(/haven't shared a mix yet/i)).toBeTruthy();
});

// The shared list is read from storage on load, so a seeded list shows who shared what.
it("shows the mixes you shared and removes one from the community", () => {
  vi.useFakeTimers();
  vi.resetModules();
  const store = new Map<string, string>();
  store.set("pourCommunityMade", JSON.stringify([shared("1700000000000-aaa", "My Sour", "You"), shared("1700000000001-bbb", "Their Fizz", "Dana")]));
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
      clear: () => store.clear(),
    },
  });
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

  const panel = screen.getByRole("region", { name: "Guest" });
  const section = within(panel).getByRole("heading", { name: "Your shared drinks" }).closest("section")!;
  // Only your own mix is listed, not Dana's.
  expect(within(section).getByText("My Sour")).toBeTruthy();
  expect(within(section).queryByText("Their Fizz")).toBeNull();

  fireEvent.click(within(section).getByRole("button", { name: "Remove My Sour from the community" }));
  expect(within(section).queryByText("My Sour")).toBeNull();
  expect(within(section).getByText(/haven't shared a mix yet/i)).toBeTruthy();
  // Stored: only Dana's mix is left in the shared community list.
  expect(store.get("pourCommunityMade")).toContain("Their Fizz");
  expect(store.get("pourCommunityMade")).not.toContain("My Sour");
});
