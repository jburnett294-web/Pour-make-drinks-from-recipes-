import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

// A custom drink saved to the side menu, ready to be taken off.
const withCustomShortcut = () => {
  // A plain store: this test browser has no localStorage of its own.
  const saved = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => { saved.set(key, value); },
      removeItem: (key: string) => { saved.delete(key); },
      clear: () => saved.clear(),
    },
  });
  localStorage.setItem("pourPersonalMade", JSON.stringify([
    { id: "mine-1", name: "Test Sour", ingredients: [{ id: "gin", label: "Gin", color: "#fff", ounces: 2 }], totalOz: 6, glass: "Martini", method: "shake" },
  ]));
  localStorage.setItem("pourPinnedCustom", JSON.stringify(["mine-1"]));
  render(<PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
};

it("asks before a custom drink leaves the side menu", () => {
  withCustomShortcut();
  const group = screen.getByRole("group", { name: "Pinned custom drinks" });
  fireEvent.click(within(group).getByRole("button", { name: "Remove Test Sour from the side menu" }));

  const confirm = screen.getAllByRole("alertdialog").find((dialog) => /Remove Test Sour\?/.test(dialog.textContent ?? ""))!;
  expect(confirm).toBeTruthy();
  expect(confirm.textContent).toContain("Recipes book");

  // Keeping it leaves the shortcut alone.
  fireEvent.click(within(confirm).getByRole("button", { name: "Keep drink" }));
  expect(screen.queryAllByRole("alertdialog")).toHaveLength(0);
  expect(within(screen.getByRole("group", { name: "Pinned custom drinks" })).getByRole("button", { name: "Open custom drink Test Sour" })).toBeTruthy();

  // Confirming takes it off.
  fireEvent.click(within(screen.getByRole("group", { name: "Pinned custom drinks" })).getByRole("button", { name: "Remove Test Sour from the side menu" }));
  const again = screen.getAllByRole("alertdialog").find((dialog) => /Remove Test Sour\?/.test(dialog.textContent ?? ""))!;
  fireEvent.click(within(again).getByRole("button", { name: "Remove from sidebar" }));
  expect(screen.queryByRole("group", { name: "Pinned custom drinks" })).toBeNull();
});
