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
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
  expect(screen.getByRole("heading", { name: "Build a custom drink" })).toBeTruthy();
};

it("offers an ingredient request below the drink's name", () => {
  openLab();
  const name = screen.getByLabelText("Name your drink");
  const request = screen.getByLabelText("Mixology Assistant");
  expect(request.tagName).toBe("TEXTAREA");
  // It sits after the name field, not before it.
  const order = [name, request].map((node) => Array.from(document.querySelectorAll("*")).indexOf(node));
  expect(order[1]).toBeGreaterThan(order[0]!);
});

it("builds the drink from the sentence", () => {
  // Pour Plus is on: the sentence names a spirit.
  localStorage.setItem("pourPlus", "1");
  openLab();
  const request = screen.getByLabelText("Mixology Assistant");
  fireEvent.change(request, {
    target: { value: "hey I have strawberries, limes, tequila and mango juice. What can I make?" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Ask the assistant" }));

  // The helper answers first, then the drink goes into the glass.
  expect(screen.getByText("Tequila Mango Sour")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Pour this drink" }));

  // The name, the pours and the steps all come from the sentence.
  expect((screen.getByLabelText("Name your drink") as HTMLInputElement).value).toBe(
    "Tequila Mango Sour",
  );
  const layers = document.querySelectorAll(".custom-layer");
  expect(layers.length).toBeGreaterThan(0);
  expect(document.querySelector(".custom-visual")?.textContent).toContain("Tequila Mango Sour");
  // Each colour layer has a name and a dot that carry its ingredient and amount.
  const wings = Array.from(document.querySelectorAll(".custom-wing .custom-wing-name")).map((node) => node.textContent);
  expect(wings).toContain("Tequila");
  expect(wings).toHaveLength(3);
  // The strawberry is a garnish, so it has no layer and no wing.
  expect(wings).not.toContain("Strawberry");
  const amounts = Array.from(document.querySelectorAll(".custom-wing b")).map((node) => node.textContent);
  expect(amounts).toHaveLength(3);
  expect(amounts).toContain("1.5 oz");
  // The list under the glass is gone: the wings carry the ingredients now.
  expect(document.querySelector(".custom-pour-list")).toBeNull();
  // The garnish has no wing, so one small line still shows it and its amount.
  const extras = document.querySelector(".custom-extras")?.textContent ?? "";
  expect(extras).toContain("Strawberry");
  expect(extras).toContain("1 garnish");
});

it("cannot build an empty request", () => {
  openLab();
  expect((screen.getByRole("button", { name: "Ask the assistant" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(screen.getByLabelText("Mixology Assistant"), { target: { value: "  " } });
  expect((screen.getByRole("button", { name: "Ask the assistant" }) as HTMLButtonElement).disabled).toBe(true);
});
