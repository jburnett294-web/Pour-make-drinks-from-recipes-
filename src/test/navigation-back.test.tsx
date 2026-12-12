import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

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

  it("closes Pay modal and Pour Solo drawer step by step on back-swipe", async () => {
    renderApp();

    // Tapping locked Community from Recipes opens Pay modal over Recipes.
    fireEvent.click(railButton(/^Community$/));
    expect(document.querySelector(".modal.open")).toBeTruthy();
    expect(document.querySelector(".all-drinks-inline")).toBeTruthy();

    window.history.back();
    await waitFor(() => {
      expect(document.querySelector(".modal.open")).toBeNull();
    });
    expect(document.querySelector(".all-drinks-inline")).toBeTruthy();

    // Going to Playground and opening Pour Solo pushes both steps cleanly.
    fireEvent.click(railButton("Pour Playground"));
    expect(screen.getByRole("heading", { name: /build a custom drink/i })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Pour Solo" }));
    expect(document.querySelector(".custom-ingredients-window.open")).toBeTruthy();

    // First back-swipe closes Pour Solo, second returns to Recipes.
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
});
