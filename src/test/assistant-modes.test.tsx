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
