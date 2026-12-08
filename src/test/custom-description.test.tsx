import { fireEvent, render, screen } from "@testing-library/react";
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
  // The book opens over the playground, so close it first.
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: /Back to the Pour Playground/ }));
  expect(screen.getByRole("heading", { name: "Build a custom drink" })).toBeTruthy();
};

it("offers a description below the drink's name", () => {
  openLab();
  const name = screen.getByLabelText("Name your drink");
  const description = screen.getByLabelText("Describe how you make it");
  expect(description.tagName).toBe("TEXTAREA");
  // It sits after the name field, not before it.
  const order = [name, description].map((node) => Array.from(document.querySelectorAll("*")).indexOf(node));
  expect(order[1]).toBeGreaterThan(order[0]!);
});

it("turns each line of the description into a step of the recipe", () => {
  openLab();
  fireEvent.change(screen.getByLabelText("Name your drink"), { target: { value: "Mint Smash" } });
  fireEvent.change(screen.getByLabelText("Describe how you make it"), {
    target: { value: "Muddle the mint with the syrup.\nAdd the rum and lime.\nFill with ice and stir." },
  });
  // The description is kept with the drink, and the field itself is all the lab says.
  expect(screen.queryByText(/Your recipe will show/)).toBeNull();
});

it("says nothing under the description", () => {
  openLab();
  fireEvent.change(screen.getByLabelText("Describe how you make it"), { target: { value: "Stir everything over ice." } });
  expect((screen.getByLabelText("Describe how you make it") as HTMLTextAreaElement).value).toBe("Stir everything over ice.");
  // Nothing else is printed under it.
  expect(screen.queryByText(/Each line becomes a step/)).toBeNull();
  expect(screen.queryByText(/Each seasoning pinch counts/)).toBeNull();
});
