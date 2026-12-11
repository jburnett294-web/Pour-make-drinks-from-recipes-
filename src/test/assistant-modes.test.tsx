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

it("answers from the offline helper without a network call", () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  openLab();

  fireEvent.click(screen.getByRole("button", { name: "Gin, lime and soda" }));

  expect(screen.getByText(/I built a/)).toBeTruthy();
  expect(fetchMock).not.toHaveBeenCalled();
});

it("sends an advanced request only after Pour Plus is on", async () => {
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

  fireEvent.click(await screen.findByRole("button", { name: "Advanced assistant" }));
  expect(screen.getByRole("button", { name: "Advanced assistant" }).getAttribute("aria-pressed")).toBe("true");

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

it("opens Pour Plus instead of the advanced helper for a free guest", () => {
  openLab();
  fireEvent.click(screen.getByRole("button", { name: "Advanced assistant, Pour Plus required" }));

  expect(screen.getByRole("heading", { name: "Pour Plus" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Offline" }).getAttribute("aria-pressed")).toBe("true");
});
