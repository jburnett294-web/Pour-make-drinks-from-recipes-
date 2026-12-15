import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PourApp } from "@/components/pour/PourApp";

function renderApp() {
  return render(
    <PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} onRecipes={() => {}} />,
  );
}

const rail = () => document.querySelector("#side") as HTMLElement;
const railButton = (name: string | RegExp) => within(rail()).getAllByRole("button", { name })[0]!;
const categories = () => screen.getByRole("group", { name: "Drink categories" });

describe("back-swipe navigation and sidebar transitions", () => {
  beforeEach(() => {
    window.localStorage?.clear();
    window.history.replaceState(null, "", "/");
  });

  afterEach(() => {
    window.localStorage?.clear();
    vi.unstubAllGlobals();
  });

  it("backs out of a category drink to the expanded category, then closes the category on the next back-swipe", async () => {
    renderApp();

    // Open Healthy inline on Recipes.
    fireEvent.click(within(categories()).getByRole("button", { name: "Healthy" }));
    expect(document.querySelector(".book-expanded-panel")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Healthy" })).toBeTruthy();

    // Open Cycle Comfort Tonic inside Healthy.
    const healthyPanel = document.querySelector(".book-expanded-panel") as HTMLElement;
    fireEvent.click(within(healthyPanel).getByRole("button", { name: /^Cycle Comfort Tonic/ }));
    expect(document.querySelector(".pour.drink-open")).toBeTruthy();
    expect(screen.getAllByRole("heading", { name: "Cycle Comfort Tonic" }).length).toBeGreaterThan(0);

    // First back-swipe returns to Recipes with Healthy still expanded (never Playground).
    window.history.back();
    await waitFor(() => {
      expect(document.querySelector(".pour.drink-open")).toBeNull();
      expect(document.querySelector(".book-expanded-panel")).toBeTruthy();
    });
    expect(screen.getByRole("heading", { name: "Healthy" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /build a custom drink/i })).toBeNull();

    // Second back-swipe closes the expanded Healthy category back to the Recipes menu.
    window.history.back();
    await waitFor(() => {
      expect(document.querySelector(".book-expanded-panel")).toBeNull();
    });
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /build a custom drink/i })).toBeNull();
  });

  it("closes an expanded category on back-swipe when no drink was opened", async () => {
    renderApp();

    fireEvent.click(within(categories()).getByRole("button", { name: "Sweet" }));
    expect(document.querySelector(".book-expanded-panel")).toBeTruthy();

    window.history.back();
    await waitFor(() => {
      expect(document.querySelector(".book-expanded-panel")).toBeNull();
    });
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  });

  it("switches immediately between Community and Recipes with no rail highlight delay or Playground flash", async () => {
    window.localStorage.setItem("pourPlus", "1");
    renderApp();

    fireEvent.click(railButton(/^Community$/));
    expect(railButton(/^Community$/)).toHaveAttribute("aria-pressed", "true");
    expect(railButton(/^All drinks$/)).toHaveAttribute("aria-pressed", "false");
    expect(railButton("Pour Playground")).toHaveAttribute("aria-pressed", "false");
    expect(document.querySelector(".community-screen")).toBeTruthy();
    expect(document.querySelector(".all-drinks-inline")).toBeNull();
    expect(document.querySelector(".custom-inline")).toBeNull();

    // Switching back to Recipes updates rail selection and screen synchronously on the same frame.
    fireEvent.click(railButton(/^All drinks$/));
    expect(railButton(/^All drinks$/)).toHaveAttribute("aria-pressed", "true");
    expect(railButton(/^Community$/)).toHaveAttribute("aria-pressed", "false");
    expect(railButton("Pour Playground")).toHaveAttribute("aria-pressed", "false");
    expect(document.querySelector(".all-drinks-inline")).toBeTruthy();
    expect(document.querySelector(".community-screen")).toBeNull();
    expect(document.querySelector(".custom-inline")).toBeNull();
    expect(document.querySelector(".pour")?.classList.contains("swapping")).toBe(false);

    // Back-swipe returns from Recipes -> Community -> Recipes step by step.
    window.history.back();
    await waitFor(() => {
      expect(document.querySelector(".community-screen")).toBeTruthy();
    });
    expect(railButton(/^Community$/)).toHaveAttribute("aria-pressed", "true");
    expect(railButton(/^All drinks$/)).toHaveAttribute("aria-pressed", "false");

    window.history.back();
    await waitFor(() => {
      expect(document.querySelector(".all-drinks-inline")).toBeTruthy();
    });
    expect(railButton(/^All drinks$/)).toHaveAttribute("aria-pressed", "true");
    expect(railButton(/^Community$/)).toHaveAttribute("aria-pressed", "false");
  });

  it("walks back step by step from Profile overlay to Community to Recipes", async () => {
    window.localStorage.setItem("pourPlus", "1");
    renderApp();

    fireEvent.click(railButton(/^Community$/));
    expect(document.querySelector(".community-screen")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));
    expect(screen.getByRole("region", { name: "Guest" })).toBeTruthy();

    // First back-swipe dismisses Profile and keeps Community open.
    window.history.back();
    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "Guest" })).toBeNull();
    });
    expect(document.querySelector(".community-screen")).toBeTruthy();

    // Second back-swipe leaves Community back to Recipes.
    window.history.back();
    await waitFor(() => {
      expect(document.querySelector(".community-screen")).toBeNull();
      expect(document.querySelector(".all-drinks-inline")).toBeTruthy();
    });
  });

  it("keeps history aligned when returning from a drink via the rail arrow before back-swiping", async () => {
    renderApp();

    fireEvent.click(within(categories()).getByRole("button", { name: "Healthy" }));
    const healthyPanel = document.querySelector(".book-expanded-panel") as HTMLElement;
    fireEvent.click(within(healthyPanel).getByRole("button", { name: /^Cycle Comfort Tonic/ }));
    expect(document.querySelector(".pour.drink-open")).toBeTruthy();

    // Return to the expanded Healthy list via the rail arrow button.
    fireEvent.click(screen.getByRole("button", { name: "Back to the recipes" }));
    expect(document.querySelector(".pour.drink-open")).toBeNull();
    expect(document.querySelector(".book-expanded-panel")).toBeTruthy();

    // Next back-swipe collapses Healthy rather than re-opening Cycle Comfort Tonic.
    await new Promise((resolve) => setTimeout(resolve, 30));
    window.history.back();
    await waitFor(() => {
      expect(document.querySelector(".book-expanded-panel")).toBeNull();
    });
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  });

  it("closes an expanded category on back-swipe without highlighting All drinks during collapse", async () => {
    renderApp();

    fireEvent.click(within(categories()).getByRole("button", { name: "Sweet" }));
    expect(document.querySelector(".book-expanded-panel")).toBeTruthy();
    expect(within(categories()).getByRole("button", { name: "Sweet" })).toHaveAttribute("aria-pressed", "true");

    window.history.back();
    await waitFor(() => {
      expect(document.querySelector(".book-expanded-panel.gathering")).toBeTruthy();
    });
    // During the 220ms fold animation, All drinks must never light up and the closing panel stays Sweet.
    expect(within(categories()).getByRole("button", { name: "All drinks" })).toHaveAttribute("aria-pressed", "false");
    expect(within(categories()).getByRole("button", { name: "Sweet" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("heading", { name: "Sweet" })).toBeTruthy();

    await waitFor(() => {
      expect(document.querySelector(".book-expanded-panel")).toBeNull();
    });
    expect(within(categories()).getByRole("button", { name: "All drinks" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  });

  it("closes Pay modal and Mixology drawer step by step on back-swipe", async () => {
    renderApp();

    // Tapping locked Boozy from Recipes opens the Pour Plus offer over Recipes.
    fireEvent.click(
      within(screen.getByRole("group", { name: "Drink categories" })).getByRole("button", { name: "Boozy" }),
    );
    expect(document.querySelector(".modal.open")).toBeTruthy();
    expect(document.querySelector(".all-drinks-inline")).toBeTruthy();

    window.history.back();
    await waitFor(() => {
      expect(document.querySelector(".modal.open")).toBeNull();
    });
    expect(document.querySelector(".all-drinks-inline")).toBeTruthy();

    // Going to Playground and opening Mixology pushes both steps cleanly.
    fireEvent.click(railButton("Pour Playground"));
    expect(screen.getByRole("heading", { name: /build a custom drink/i })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Mixology" }));
    expect(document.querySelector(".custom-ingredients-window.open")).toBeTruthy();

    // First back-swipe closes Mixology, second returns to Recipes.
    window.history.back();
    await waitFor(() => {
      expect(document.querySelector(".custom-ingredients-window.open")).toBeNull();
    });
    expect(screen.getByRole("heading", { name: /build a custom drink/i })).toBeTruthy();

    window.history.back();
    await waitFor(() => {
      expect(document.querySelector(".all-drinks-inline")).toBeTruthy();
    });
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  });

  it("leaves Pour Together on the phone back step and never draws a second screen", async () => {
    window.localStorage.setItem("pourPlus", "1");
    renderApp();

    fireEvent.click(railButton(/^Pour Together$/));
    expect(document.querySelector(".together-screen")).toBeTruthy();
    // The game is a screen, not a drink over the book, and it covers Community.
    expect(document.querySelector(".pour.drink-open")).toBeNull();
    expect(document.querySelector(".all-drinks-inline")).toBeNull();
    expect(document.querySelector(".community-screen")).toBeNull();

    // The Android back step reaches the game itself, not a phantom drink under it.
    const back = (window as unknown as { __pourBack?: () => boolean }).__pourBack;
    expect(back?.()).toBe(true);

    await waitFor(() => {
      expect(document.querySelector(".together-screen")).toBeNull();
    });
    expect(document.querySelector(".all-drinks-inline")).toBeTruthy();
    expect(document.querySelector(".community-screen")).toBeNull();
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  });

  it("leaves Pour Together on the browser back step when no room is open", async () => {
    window.localStorage.setItem("pourPlus", "1");
    renderApp();

    fireEvent.click(railButton(/^Pour Together$/));
    expect(document.querySelector(".together-screen")).toBeTruthy();

    window.history.back();
    await waitFor(() => {
      expect(document.querySelector(".together-screen")).toBeNull();
    });
    expect(document.querySelector(".all-drinks-inline")).toBeTruthy();
    expect(document.querySelector(".community-screen")).toBeNull();
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  });

  it("leaves Pour Together to Recipes and a later back step never reopens the game or Community", async () => {
    window.localStorage.setItem("pourPlus", "1");
    renderApp();

    fireEvent.click(railButton(/^Community$/));
    expect(document.querySelector(".community-screen")).toBeTruthy();
    fireEvent.click(railButton(/^Pour Together$/));
    expect(document.querySelector(".together-screen")).toBeTruthy();

    // The phone back step leaves the game on the Recipes book, not on Community.
    const back = (window as unknown as { __pourBack?: () => boolean }).__pourBack;
    expect(back?.()).toBe(true);
    await waitFor(() => {
      expect(document.querySelector(".together-screen")).toBeNull();
    });
    expect(document.querySelector(".community-screen")).toBeNull();
    expect(document.querySelector(".all-drinks-inline")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();

    // A later back step from a category returns to Recipes, not to the game or Community.
    fireEvent.click(within(categories()).getByRole("button", { name: "Healthy" }));
    expect(document.querySelector(".book-expanded-panel")).toBeTruthy();
    window.history.back();
    await waitFor(() => {
      expect(document.querySelector(".book-expanded-panel")).toBeNull();
    });
    expect(document.querySelector(".together-screen")).toBeNull();
    expect(document.querySelector(".community-screen")).toBeNull();
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  });

  it("asks before a browser back leaves a room, then exits cleanly after backing out", async () => {
    window.localStorage.setItem("pourPlus", "1");
    const room = {
      code: "ABCD",
      host: { id: "host-1", name: "Guest" },
      guest: null,
      startAt: null,
      target: null,
      tiles: [],
      picks: { host: [], guest: [] },
      wrongs: { host: 0, guest: 0 },
      penaltyMs: 1500,
      now: Date.now(),
      served: { host: null, guest: null },
      left: { host: false, guest: false },
      winner: null,
      you: "host",
    };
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
        if (url.startsWith("/api/together/room")) return json({ room });
        if (url === "/api/together/leave") return json({ ok: true, room: null });
        if (url.endsWith("/api/realtime/ticket")) return new Response(null, { status: 401 });
        return new Response(null, { status: 404 });
      }),
    );
    renderApp();

    fireEvent.click(railButton(/^Pour Together$/));
    fireEvent.click(screen.getByRole("button", { name: "Create a room" }));
    await waitFor(() => {
      expect(document.querySelector(".together-code")?.textContent).toBe("ABCD");
    });

    // A browser back step in a room asks first, stays in the game, and puts its history entry back.
    window.history.back();
    await waitFor(() => {
      expect(screen.getByRole("dialog", { name: "Back out?" })).toBeTruthy();
    });
    expect(document.querySelector(".together-screen")).toBeTruthy();
    expect(document.querySelector(".all-drinks-inline")).toBeNull();

    // A phone back step closes the open confirm and stays in the room.
    const back = (window as unknown as { __pourBack?: () => boolean }).__pourBack;
    act(() => {
      expect(back?.()).toBe(true);
    });
    expect(screen.queryByRole("dialog", { name: "Back out?" })).toBeNull();
    expect(document.querySelector(".together-screen")).toBeTruthy();

    // The history entry is still armed, so the next browser back step asks again.
    window.history.back();
    await waitFor(() => {
      expect(screen.getByRole("dialog", { name: "Back out?" })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole("button", { name: "Keep racing" }));
    expect(screen.queryByRole("dialog", { name: "Back out?" })).toBeNull();
    window.history.back();
    await waitFor(() => {
      expect(screen.getByRole("dialog", { name: "Back out?" })).toBeTruthy();
    });

    // Back out of the room, then leave the game with the phone back step.
    fireEvent.click(screen.getByRole("button", { name: "Back out" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Back out?" })).toBeNull();
      expect(screen.getByRole("button", { name: "Create a room" })).toBeTruthy();
    });
    act(() => {
      expect(back?.()).toBe(true);
    });
    await waitFor(() => {
      expect(document.querySelector(".together-screen")).toBeNull();
    });
    expect(document.querySelector(".all-drinks-inline")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();

    // A later back step from a category must not reopen the game.
    fireEvent.click(within(categories()).getByRole("button", { name: "Healthy" }));
    expect(document.querySelector(".book-expanded-panel")).toBeTruthy();
    window.history.back();
    await waitFor(() => {
      expect(document.querySelector(".book-expanded-panel")).toBeNull();
    });
    expect(document.querySelector(".together-screen")).toBeNull();
    expect(document.querySelector(".community-screen")).toBeNull();
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  });

  it("asks before the phone back step leaves a live robot race and closes the confirm on the next step", async () => {
    window.localStorage.setItem("pourPlus", "1");
    renderApp();

    fireEvent.click(railButton(/^Pour Together$/));
    fireEvent.click(screen.getByRole("button", { name: "Race the robot" }));
    fireEvent.click(screen.getByRole("button", { name: "Start the race" }));

    const back = (window as unknown as { __pourBack?: () => boolean }).__pourBack;
    const stepBack = () =>
      act(() => {
        expect(back?.()).toBe(true);
      });
    // A live race asks first.
    stepBack();
    expect(screen.getByRole("dialog", { name: "Back out?" })).toBeTruthy();
    // The next back step closes the confirm and keeps the race on screen.
    stepBack();
    expect(screen.queryByRole("dialog", { name: "Back out?" })).toBeNull();
    expect(document.querySelector(".together-screen")).toBeTruthy();
    // Another back step asks again, and Back out ends the race.
    stepBack();
    expect(screen.getByRole("dialog", { name: "Back out?" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Back out" }));
    expect(screen.queryByRole("dialog", { name: "Back out?" })).toBeNull();
    expect(screen.getByRole("button", { name: "Race again" })).toBeTruthy();

    // Back to the game menu, then out of the game to Recipes.
    fireEvent.click(document.querySelector(".together-result-back") as HTMLElement);
    expect(screen.getByRole("button", { name: "Race the robot" })).toBeTruthy();
    stepBack();
    await waitFor(() => {
      expect(document.querySelector(".together-screen")).toBeNull();
    });
    expect(document.querySelector(".all-drinks-inline")).toBeTruthy();
    expect(document.querySelector(".community-screen")).toBeNull();
    expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  });
});
