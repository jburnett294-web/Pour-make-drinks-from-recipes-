import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

beforeEach(() => {
  const kept = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, String(value)),
      removeItem: (key: string) => void kept.delete(key),
      clear: () => kept.clear(),
      key: (index: number) => Array.from(kept.keys())[index] ?? null,
      get length() {
        return kept.size;
      },
    },
  });
});

const openLab = () => {
  // Pour Plus is on: a spirit cannot go in the glass without it.
  localStorage.setItem("pourPlus", "1");
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: /Back to the Pour Playground/ }));
  expect(screen.getByRole("heading", { name: "Build a custom drink" })).toBeTruthy();
};

const fill = () => document.querySelector(".custom-fill")?.textContent ?? "";
const amountsIn = (group: string) => screen.getByRole("group", { name: `How much each tap adds in ${group}` });

it("offers the amounts on the ingredient list itself, beside the unit marks", () => {
  openLab();
  const row = amountsIn("Juices");
  // Half an ounce and up, for the juices shown right below.
  expect(within(row).getAllByRole("button").map((button) => button.textContent))
    .toEqual(["+0.5 oz", "+1 oz", "+1.5 oz", "+2 oz"]);
  expect(within(row).getByRole("button", { name: "+0.5 oz" }).getAttribute("aria-pressed")).toBe("true");
  // It sits inside the Juices list, above the juices themselves.
  expect(row.closest(".custom-splash-group")).toBeTruthy();
  expect(row.nextElementSibling?.textContent).toContain("Apple juice");
});

it("counts a pinch and up for seasonings, with the same amounts", () => {
  openLab();
  fireEvent.click(screen.getByText("Seasonings"));
  const row = amountsIn("Seasonings");
  expect(within(row).getAllByRole("button").map((button) => button.textContent))
    .toEqual(["+1 pinch", "+2 pinches", "+3 pinches", "+4 pinches"]);
  expect(screen.getByRole("button", { name: "Add 1 pinch of Salt" })).toBeTruthy();
  fireEvent.click(within(row).getByRole("button", { name: "+3 pinches" }));
  expect(screen.getByRole("button", { name: "Add 3 pinches of Salt" })).toBeTruthy();
});

it("pours the amount picked on the row, so two taps make three ounces", () => {
  openLab();
  fireEvent.click(within(amountsIn("Liquors")).getByRole("button", { name: "+1.5 oz" }));
  expect(screen.getByRole("button", { name: "Add 1.5 oz of Vodka" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Add 1.5 oz of Vodka" }));
  fireEvent.click(screen.getByRole("button", { name: "Add 1.5 oz of Vodka" }));
  expect(fill()).toBe("3 / 18 oz capacity");
});

it("never lets a pinch fill the glass", () => {
  openLab();
  // Pick the amount first, then pour it: the chip sets how much the next tap adds.
  fireEvent.click(screen.getByText("Seasonings"));
  fireEvent.click(within(amountsIn("Seasonings")).getByRole("button", { name: "+1 pinch" }));
  const before = fill();
  fireEvent.click(screen.getByRole("button", { name: "Add 1 pinch of Salt" }));
  expect(fill()).toBe(before);
});

it("keeps the amounts as chips on the list, with the unit mark on every row", () => {
  openLab();
  fireEvent.click(screen.getByText("Bitters"));
  const row = amountsIn("Bitters");
  const chips = within(row).getAllByRole("button");
  // One chip per amount, the first one on, each with its own unit word.
  expect(chips.map((chip) => chip.textContent)).toEqual(["+1 dash", "+2 dashes", "+3 dashes", "+4 dashes"]);
  expect(chips[0]!.className).toContain("on");
  expect(chips.slice(1).every((chip) => !chip.className.includes("on"))).toBe(true);
  // The amount row is the first thing in the list, and every bitters row carries the drop mark.
  const list = row.closest(".custom-splash-group")!;
  expect(list.firstElementChild).toBe(row);
  for (const rowButton of Array.from(list.querySelectorAll<HTMLButtonElement>(".custom-splash"))) {
    expect(rowButton.querySelector(".custom-splash-amount svg"), rowButton.textContent ?? "").toBeTruthy();
  }
  // The badge counts what is already in the glass, not the next tap.
  const badges = () =>
    Array.from(list.querySelectorAll(".custom-splash-amount span")).map((node) => node.textContent);
  expect(badges().every((text) => text === "0")).toBe(true);
  fireEvent.click(list.querySelectorAll<HTMLButtonElement>(".custom-splash")[0]!);
  expect(badges()[0]).toBe("1");
  fireEvent.click(list.querySelectorAll<HTMLButtonElement>(".custom-splash")[0]!);
  expect(badges()[0]).toBe("2");
});

it("measures ice in cups, half a cup and up, without filling the glass", () => {
  openLab();
  fireEvent.click(screen.getByText("Ice"));
  const row = amountsIn("Ice");
  expect(within(row).getAllByRole("button").map((button) => button.textContent))
    .toEqual(["+½ cup", "+1 cup", "+1½ cups", "+2 cups", "+2½ cups", "+3 cups"]);
  // Every ice row reads in cups, not portions.
  const list = row.closest(".custom-splash-group")!;
  for (const iceRow of Array.from(list.querySelectorAll<HTMLButtonElement>(".custom-splash"))) {
    expect(iceRow.getAttribute("aria-label"), iceRow.textContent ?? "").toContain("cup");
    expect(iceRow.textContent).not.toContain("portion");
  }
  // Shaker ice is strained out of a shaken drink, so a cup adds nothing to the capacity.
  const before = fill();
  fireEvent.click(within(row).getByRole("button", { name: "+1 cup" }));
  fireEvent.click(screen.getByRole("button", { name: /Add 1 cup of Crushed ice/ }));
  expect(fill()).toBe(before);
});
