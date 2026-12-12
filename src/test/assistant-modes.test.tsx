import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { PourApp } from "@/components/pour/PourApp";

const openLab = () => {
  render(
    <PourApp
      drinkId="__playground"
      filter="all"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it("sends an advanced request when Pour Plus is on", async () => {
  localStorage.setItem("pourPlus", "1");
  const answer = {
    kind: "drink" as const,
    message: "Advanced picked a Gimlet.",
    note: "Serve it very cold.",
    plan: {
      name: "Gimlet",
      pours: [
        {
          id: "gin",
          label: "Gin",
          color: "#C5E6D0",
          category: "liquors",
          amount: 1.5,
          known: true,
        },
        {
          id: "lime-juice",
          label: "Lime juice",
          color: "#B7D97A",
          category: "juices",
          amount: 1,
          known: true,
        },
      ],
      totalOz: 2.5,
      method: "shake" as const,
      glass: "Cocktail glass",
      steps: ["Add the gin and lime juice to a shaker.", "Shake with ice.", "Strain into the glass."],
    },
  };
  const fetchMock = vi.fn(async (..._args: Parameters<typeof fetch>) => ({
    ok: true,
    status: 200,
    json: async () => answer,
  }));
  vi.stubGlobal("fetch", fetchMock);
  openLab();

  fireEvent.change(screen.getByPlaceholderText(/Ask for a drink idea/), {
    target: { value: "something bright with gin and lime" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Ask the assistant" }));

  expect(await screen.findByText("Advanced picked a Gimlet.")).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, init] = fetchMock.mock.calls[0]!;
  expect(url).toBe("/api/advanced-assistant");
  const headers = init?.headers as Record<string, string>;
  expect(headers["X-Pour-Plus"]).toBe("1");
  expect(String(init?.body)).toContain("something bright with gin and lime");
});

it("asks for Pour Plus when a free guest asks", () => {
  openLab();

  fireEvent.change(screen.getByPlaceholderText(/Ask for a drink idea/), {
    target: { value: "something bright with gin and lime" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Ask the assistant" }));

  expect(screen.getByRole("heading", { name: "Pour Plus" })).toBeTruthy();
  expect(screen.queryByText("Advanced picked a Gimlet.")).toBeNull();
});

it("sends mode and cup size, pours bespoke ingredients into a glass jug, and supports follow-up tweaks", async () => {
  localStorage.setItem("pourPlus", "1");
  const jugAnswer = {
    kind: "drink" as const,
    message: "Built a big apple-forward jug with a hint of pineapple.",
    note: "Serve chilled over ice.",
    tastingNotes: ["Crisp apple", "Light tropical lift"],
    followUps: ["Add ginger spice"],
    plan: {
      name: "Apple Pineapple Jug",
      pours: [
        {
          id: "apple-juice",
          label: "Apple juice",
          color: "#CFE27D",
          category: "juices",
          amount: 164,
          known: true,
        },
        {
          id: "ai-pineapple-puree",
          label: "Fresh pineapple puree",
          color: "#F4D35E",
          category: "juices",
          amount: 32,
          known: false,
        },
      ],
      totalOz: 196,
      method: "stir" as const,
      glass: "Glass jug",
      steps: ["Pour apple juice and fresh pineapple puree into a glass jug.", "Stir gently."],
    },
  };

  const fetchMock = vi.fn(async (..._args: Parameters<typeof fetch>) => ({
    ok: true,
    status: 200,
    json: async () => jugAnswer,
  }));
  vi.stubGlobal("fetch", fetchMock);
  openLab();

  fireEvent.click(screen.getByRole("button", { name: "Zero-proof" }));
  fireEvent.click(screen.getByRole("button", { name: /Auto glass/ }));
  fireEvent.click(screen.getByRole("button", { name: /Glass jug/ }));

  fireEvent.change(screen.getByPlaceholderText(/Ask for a drink idea/), {
    target: { value: "big jug of apple juice and light pineapple" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Ask the assistant" }));

  expect(await screen.findByText("Apple Pineapple Jug")).toBeTruthy();
  const [, firstInit] = fetchMock.mock.calls[0]!;
  const firstPayload = JSON.parse(String(firstInit?.body)) as {
    mode?: string;
    preferredGlass?: string;
  };
  expect(firstPayload.mode).toBe("zero-proof");
  expect(firstPayload.preferredGlass).toBe("Glass jug");

  fireEvent.click(screen.getByRole("button", { name: "Pour this drink" }));
  expect(document.querySelector(".custom-fill")?.textContent).toContain("196 / 196 oz capacity");
  expect(document.querySelector(".custom-visual")?.textContent).toContain("Fresh pineapple puree");

  fireEvent.click(screen.getByRole("button", { name: "Add ginger spice" }));
  expect(await screen.findByText("Built a big apple-forward jug with a hint of pineapple.")).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledTimes(2);
  const [, secondInit] = fetchMock.mock.calls[1]!;
  const secondPayload = JSON.parse(String(secondInit?.body)) as {
    currentDrink?: { name: string; glass: string };
    history?: unknown[];
  };
  expect(secondPayload.currentDrink?.name).toBe("Apple Pineapple Jug");
  expect(secondPayload.currentDrink?.glass).toBe("Glass jug");
  expect(secondPayload.history?.length).toBeGreaterThan(0);
});

