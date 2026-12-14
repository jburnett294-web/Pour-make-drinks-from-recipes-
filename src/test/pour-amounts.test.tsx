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
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
  expect(screen.getByRole("heading", { name: "Build a custom drink" })).toBeTruthy();
};

const fill = () => document.querySelector(".custom-fill")?.textContent ?? "";
const amountInput = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const add = (label: string) => fireEvent.click(screen.getByRole("button", { name: label }));

it("starts each ingredient at a sensible amount for its kind", () => {
  openLab();
  fireEvent.click(screen.getByText("Juices"));
  add("Add Apple juice");
  expect(amountInput("Amount of Apple juice in oz").value).toBe("2");
  expect(fill()).toBe("2 / 3.5 oz capacity");
});

it("counts dashes and pinches in their own units, not in ounces", () => {
  openLab();
  fireEvent.click(screen.getByText("Seasonings"));
  add("Add Salt");
  expect(amountInput("Amount of Salt in pinch").value).toBe("1");
  expect(fill()).toBe("0 / 3.5 oz capacity");

  fireEvent.click(screen.getByText("Bitters"));
  add("Add Aromatic bitters");
  expect(amountInput("Amount of Aromatic bitters in dashes").value).toBe("2");
  // Bitters and seasonings add flavour, not volume.
  expect(fill()).toBe("0 / 3.5 oz capacity");
});

it("changes one pour in quarter ounces, then removes it", () => {
  openLab();
  fireEvent.click(screen.getByText("Liquors"));
  add("Add Gin");
  expect(amountInput("Amount of Gin in oz").value).toBe("1.5");

  fireEvent.click(screen.getByRole("button", { name: "More Gin" }));
  expect(amountInput("Amount of Gin in oz").value).toBe("1.75");

  fireEvent.change(amountInput("Amount of Gin in oz"), { target: { value: "2.25" } });
  expect(amountInput("Amount of Gin in oz").value).toBe("2.25");
  expect(fill()).toBe("2.25 / 3.5 oz capacity");

  fireEvent.click(screen.getByRole("button", { name: "Less Gin" }));
  expect(amountInput("Amount of Gin in oz").value).toBe("2");

  fireEvent.click(screen.getByRole("button", { name: "Remove Gin" }));
  expect(screen.queryByLabelText("Amount of Gin in oz")).toBeNull();
  expect(fill()).toBe("0 / 3.5 oz capacity");
});

it("adds any ingredient by name, even when the bar list has no match", () => {
  openLab();
  fireEvent.click(screen.getByText("Add your own ingredient"));
  const form = document.querySelector<HTMLElement>(".custom-own-form")!;
  fireEvent.change(within(form).getByLabelText("Your own ingredient"), {
    target: { value: "Yuzu tonic" },
  });
  fireEvent.click(within(form).getByRole("combobox", { name: "Ingredient type" }));
  // The list sits in a portal, so it is found on the page, not inside the form.
  fireEvent.click(screen.getByRole("option", { name: "Mixer" }));
  fireEvent.click(within(form).getByRole("button", { name: "Add" }));

  expect(document.querySelector(".custom-mix-name")?.textContent).toBe("Yuzu tonic");
  expect(amountInput("Amount of Yuzu tonic in oz").value).toBe("3");
  expect(fill()).toBe("3 / 3.5 oz capacity");
});

it("empties the glass but keeps the name", () => {
  openLab();
  fireEvent.change(screen.getByLabelText("Name your drink"), { target: { value: "My house mix" } });
  fireEvent.click(screen.getByText("Juices"));
  add("Add Apple juice");
  fireEvent.click(screen.getByRole("button", { name: "Empty" }));
  expect(fill()).toBe("0 / 3.5 oz capacity");
  expect(document.querySelector(".custom-mix-row")).toBeNull();
  expect((screen.getByLabelText("Name your drink") as HTMLInputElement).value).toBe("My house mix");
});
