import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PourApp } from "@/components/pour/PourApp";
import type { TogetherRoom, TogetherTarget } from "@/lib/together";
import { seedCommunity } from "./community-fixture";

const target: TogetherTarget = {
  name: "Lime Drop",
  glass: "Shot glass",
  ingredients: [
    { name: "Vodka", color: "#D8ECF2" },
    { name: "Lime", color: "#B3CD4E" },
  ],
};

function makeRoom(overrides: Partial<TogetherRoom> = {}): TogetherRoom {
  const now = Date.now();
  return {
    code: "ABCD",
    host: { id: "host-1", name: "Guest" },
    guest: { id: "guest-1", name: "Sam" },
    startAt: now - 5_000,
    target,
    tiles: [],
    picks: { host: [], guest: [] },
    wrongs: { host: 1, guest: 0 },
    scores: { host: 15, guest: 10 },
    drinks: { host: 1, guest: 1 },
    penalties: { host: 3_000, guest: 0 },
    penaltyMs: 3_000,
    roundMs: 60_000,
    roundIndex: 1,
    now,
    left: { host: false, guest: false },
    winner: null,
    you: "host",
    ...overrides,
  };
}

beforeEach(() => {
  seedCommunity();
  localStorage.setItem("pourPlus", "1");
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

function renderApp() {
  return render(
    <PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />,
  );
}

function openCreateRoom() {
  fireEvent.click(screen.getAllByRole("button", { name: "Pour Together" })[0]!);
  fireEvent.click(screen.getByRole("button", { name: "Play Competitive Pour" }));
  fireEvent.click(screen.getByRole("button", { name: "Create a room" }));
}

describe("live race", () => {
  it("shows the countdown, scores and mistake costs for wrong and under pours", async () => {
    let current = makeRoom();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const json = (body: unknown) =>
          new Response(JSON.stringify(body), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        if (url === "/api/together/create") return json({ code: "ABCD" });
        if (url === "/api/together/leave") return json({ ok: true, room: null });
        if (url.startsWith("/api/together/room")) return json({ room: { ...current, now: Date.now() } });
        if (url.endsWith("/api/realtime/ticket")) return new Response(null, { status: 401 });
        if (url === "/api/wallet") {
          return json({ points: 0, bought: [], fromGames: 0, fromSales: 0 });
        }
        if (url === "/api/together/pick") {
          const body = JSON.parse(String(init?.body)) as { ingredient: string };
          if (body.ingredient === "Vodka" && current.picks.host.length === 0) {
            current = {
              ...current,
              picks: { host: ["Vodka"], guest: [] },
              now: Date.now(),
            };
            return json({ room: current, correct: true, penaltyMs: 0, mistakeKind: null });
          }
          current = {
            ...current,
            picks: { host: [], guest: [] },
            wrongs: { host: 2, guest: current.wrongs.guest },
            scores: { host: 10, guest: current.scores.guest },
            penalties: { host: 6_000, guest: current.penalties.guest },
            now: Date.now(),
          };
          return json({ room: current, correct: false, penaltyMs: 3_000, mistakeKind: "wrong" });
        }
        if (url === "/api/together/serve") {
          current = {
            ...current,
            picks: { host: [], guest: [] },
            wrongs: { host: 3, guest: current.wrongs.guest },
            scores: { host: 5, guest: current.scores.guest },
            penalties: { host: 9_000, guest: current.penalties.guest },
            now: Date.now(),
          };
          return json({ room: current, served: false, penaltyMs: 3_000, mistakeKind: "underpour" });
        }
        return new Response(null, { status: 404 });
      }),
    );
    renderApp();
    openCreateRoom();

    await waitFor(() => {
      expect(document.querySelector(".together-code")?.textContent).toBe("ABCD");
      expect(document.querySelector(".together-scoreline")?.textContent).toContain("You 15");
    });
    // 60 seconds minus 5 seconds elapsed and 3 seconds of penalty.
    expect(document.querySelector(".together-live-clock strong")?.textContent).toBe("0:52");
    expect(document.querySelector(".together-scoreline")?.textContent).toContain("Sam 10");

    // Wrong ingredient: -5 points and -3 seconds.
    const bar = screen.getByRole("group", { name: "Ingredients" });
    const gin = Array.from(bar.querySelectorAll("button")).find((button) =>
      (button.textContent ?? "").includes("Gin"),
    )!;
    fireEvent.click(gin);
    await waitFor(() => {
      expect(screen.getByText(/Wrong ingredient! -3 seconds and -5 points/)).toBeTruthy();
      expect(document.querySelector(".together-scoreline")?.textContent).toContain("You 10");
    });

    // One right pour, then Serve early: an underpour, -5 more points and -3 more seconds.
    const vodka = Array.from(bar.querySelectorAll("button")).find((button) =>
      (button.textContent ?? "").includes("Vodka"),
    )!;
    fireEvent.click(vodka);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Serve early" })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole("button", { name: "Serve early" }));
    await waitFor(() => {
      expect(screen.getByText(/Underpour! -3 seconds and -5 points/)).toBeTruthy();
      expect(document.querySelector(".together-scoreline")?.textContent).toContain("You 5");
    });
  });

  it("shows how many pours a repeated ingredient needs in a live room", async () => {
    const cherry: TogetherTarget = {
      name: "Whiskey Cherry",
      glass: "Rocks glass",
      ingredients: [
        { name: "Whiskey", color: "#D49233" },
        { name: "Whiskey", color: "#D49233" },
        { name: "Cherry", color: "#C22C43" },
      ],
    };
    const current = makeRoom({
      target: cherry,
      picks: { host: [], guest: [] },
      wrongs: { host: 0, guest: 0 },
      penalties: { host: 0, guest: 0 },
      scores: { host: 0, guest: 0 },
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        const json = (body: unknown) =>
          new Response(JSON.stringify(body), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        if (url === "/api/together/create") return json({ code: "ABCD" });
        if (url.startsWith("/api/together/room")) return json({ room: { ...current, now: Date.now() } });
        if (url.endsWith("/api/realtime/ticket")) return new Response(null, { status: 401 });
        if (url === "/api/wallet") return json({ points: 0, bought: [], fromGames: 0, fromSales: 0 });
        return new Response(null, { status: 404 });
      }),
    );
    renderApp();
    openCreateRoom();

    await waitFor(() => {
      expect(document.querySelector(".together-code")?.textContent).toBe("ABCD");
      expect(screen.getByRole("group", { name: "Ingredients" })).toBeTruthy();
    });
    const bar = screen.getByRole("group", { name: "Ingredients" });
    const whiskey = Array.from(bar.querySelectorAll("button")).find((button) =>
      (button.textContent ?? "").includes("Whiskey"),
    )!;
    expect(whiskey.querySelector(".together-tile-need")?.textContent).toBe("×2");
    expect(document.querySelector(".together-recipe")?.textContent).toContain("×2");
  });

  it("ends at 60 seconds and shows the final score and banked points", async () => {
    const now = Date.now();
    const current = makeRoom({
      startAt: now - 59_950,
      wrongs: { host: 0, guest: 0 },
      penalties: { host: 0, guest: 0 },
      scores: { host: 25, guest: 10 },
      now,
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        const json = (body: unknown) =>
          new Response(JSON.stringify(body), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        if (url === "/api/together/create") return json({ code: "ABCD" });
        if (url === "/api/together/leave") return json({ ok: true, room: null });
        if (url.startsWith("/api/together/room")) return json({ room: { ...current, now: Date.now() } });
        if (url.endsWith("/api/realtime/ticket")) return new Response(null, { status: 401 });
        if (url === "/api/wallet") {
          return json({ points: 25, bought: [], fromGames: 25, fromSales: 0 });
        }
        return new Response(null, { status: 404 });
      }),
    );
    renderApp();
    openCreateRoom();

    await waitFor(() => {
      expect(document.querySelector(".together-result")).toBeTruthy();
    });
    expect(screen.getByText("Time's up")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "You win!" })).toBeTruthy();
    expect(screen.getByText("+25 points")).toBeTruthy();
  });
});
