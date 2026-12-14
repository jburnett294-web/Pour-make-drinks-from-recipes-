import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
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

afterEach(() => {
  vi.unstubAllGlobals();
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

it("builds the drink from the sentence", async () => {
  // Pour Plus is on: the sentence goes to the online helper.
  localStorage.setItem("pourPlus", "1");
  const answer = {
    kind: "drink" as const,
    message: "I built a Tequila Mango Sour.",
    note: "Shake it cold.",
    plan: {
      name: "Tequila Mango Sour",
      pours: [
        { id: "tequila", label: "Tequila", color: "#E6E8C5", category: "liquors", amount: 1.5, known: true },
        { id: "lime-juice", label: "Lime juice", color: "#B7D97A", category: "juices", amount: 1, known: true },
        { id: "mango-juice", label: "Mango juice", color: "#F0A22E", category: "juices", amount: 1.5, known: true },
        { id: "strawberry", label: "Strawberry", color: "#D94A55", category: "garnishes", amount: 1, known: true },
      ],
      totalOz: 4,
      method: "shake" as const,
      glass: "Rocks glass",
      steps: [
        "Add the tequila, lime juice and mango juice to a shaker.",
        "Shake with ice for 10 seconds.",
        "Strain into a rocks glass.",
        "Garnish with strawberry.",
      ],
    },
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: true, status: 200, json: async () => answer })),
  );
  openLab();
  const request = screen.getByLabelText("Mixology Assistant");
  fireEvent.change(request, {
    target: { value: "hey I have strawberries, limes, tequila and mango juice. What can I make?" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Pour" }));

  // The helper answers, and the drink goes straight into the glass.
  expect(
    await screen.findByText("Tequila Mango Sour", { selector: ".ai-drink-title" }),
  ).toBeTruthy();

  // The name, the pours and the steps all come from the answer.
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
  // The 4 oz answer is scaled to fill the 8 oz rocks glass, so each pour doubles.
  expect(amounts).toContain("3 oz");
  expect(document.querySelector(".custom-fill")?.textContent).toContain("8 / 8 oz capacity");
  // The list under the glass is gone: the wings carry the ingredients now.
  expect(document.querySelector(".custom-pour-list")).toBeNull();
  // The garnish has no wing, so one small line still shows it and its amount.
  const extras = document.querySelector(".custom-extras")?.textContent ?? "";
  expect(extras).toContain("Strawberry");
  expect(extras).toContain("1 garnish");
});

it("cannot build an empty request", () => {
  openLab();
  expect((screen.getByRole("button", { name: "Pour" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(screen.getByLabelText("Mixology Assistant"), { target: { value: "  " } });
  expect((screen.getByRole("button", { name: "Pour" }) as HTMLButtonElement).disabled).toBe(true);
});
