import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PourApp } from "@/components/pour/PourApp";
import { seedCommunity } from "./community-fixture";

beforeEach(() => {
  seedCommunity();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

function renderApp() {
  return render(
    <PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />,
  );
}

function openRobotRace() {
  fireEvent.click(screen.getAllByRole("button", { name: "Pour Together" })[0]!);
  fireEvent.click(screen.getByRole("button", { name: "Play Competitive Pour" }));
  fireEvent.click(screen.getByRole("button", { name: "Race a robot" }));
  fireEvent.click(screen.getByRole("button", { name: /Start the shift/ }));
}

/** Read the ticket chips and tap each bottle, mixer and garnish the drink needs. */
function pourTicket() {
  const chips = Array.from(document.querySelectorAll(".sp-chip"));
  for (const chip of chips) {
    const label = chip.getAttribute("aria-label") ?? "";
    const name = label.split(":")[0]!;
    const left = label.includes("done") ? 0 : Number(/(\d+) left/.exec(label)?.[1] ?? 0);
    const button = screen.getByRole("button", { name: new RegExp(`^(Pour|Add) ${name}$`) });
    for (let count = 0; count < left; count += 1) fireEvent.click(button);
  }
}

describe("robot race", () => {
  it("is a 60-second score rush with paid mistakes, a serve-early underpour and a banked final score", () => {
    vi.useFakeTimers();
    renderApp();
    openRobotRace();

    expect(document.querySelector(".sp-clock")?.textContent).toBe("1:00");
    expect(document.querySelector(".sp-scorebar")?.textContent).toContain("10 points a drink");
    expect(document.querySelector(".sp-scorebar")?.textContent).toContain("+5 for a clean drink");

    // Finish the first drink quickly: a clean drink pays 15 points.
    pourTicket();
    expect(document.querySelector(".sp-callout")?.textContent).toContain("Served! +15 points");
    expect(document.querySelector(".sp-scorebar")?.textContent).toContain("You 15");

    // Let the callout clear and the next drink arrive.
    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(document.querySelector(".sp-callout")).toBeNull();

    // Wrong ingredient: -5 points and -3 seconds, glass dumped.
    const chips = Array.from(document.querySelectorAll(".sp-chip")).map(
      (chip) => chip.getAttribute("aria-label")!.split(":")[0]!,
    );
    const allPourButtons = Array.from(document.querySelectorAll<HTMLButtonElement>(".sp-item"));
    const wrong = allPourButtons.find(
      (button) => !chips.some((name) => button.getAttribute("aria-label")?.endsWith(name)),
    )!;
    fireEvent.click(wrong);
    expect(document.querySelector(".sp-stage-note")?.textContent).toBe(
      "Wrong ingredient! -3 seconds and -5 points.",
    );
    expect(document.querySelector(".sp-scorebar")?.textContent).toContain("You 10");
    expect(document.querySelector(".sp-clock")?.textContent).toBe("0:57");
    act(() => {
      vi.advanceTimersByTime(480);
    });

    // Serve early after one right pour: an underpour, -5 more points and -3 more seconds.
    const first = document.querySelector<HTMLButtonElement>(".sp-chip");
    const firstName = first!.getAttribute("aria-label")!.split(":")[0]!;
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^(Pour|Add) ${firstName}$`) }));
    fireEvent.click(screen.getByRole("button", { name: "Serve early" }));
    expect(document.querySelector(".sp-stage-note")?.textContent).toBe(
      "Underpour! -3 seconds and -5 points.",
    );
    expect(document.querySelector(".sp-scorebar")?.textContent).toContain("You 5");
    expect(document.querySelector(".sp-clock")?.textContent).toBe("0:53");

    // The one-minute clock ends the round and banks the player's final score.
    act(() => {
      vi.advanceTimersByTime(61_000);
    });
    expect(document.querySelector(".sp-result")).toBeTruthy();
    expect(document.querySelector(".sp-result-eyebrow")?.textContent).toBe("Time's up");
    const finalScore = document.querySelector(".sp-result-score .you b")?.textContent ?? "";
    expect(Number(finalScore)).toBeGreaterThanOrEqual(5);
    expect(localStorage.getItem("pourPoints")).toBe(finalScore);
    expect(localStorage.getItem("pourPointsGames")).toBe(finalScore);
  });

  it("bases the intro copy on the shared one-minute rules", () => {
    renderApp();
    fireEvent.click(screen.getAllByRole("button", { name: "Pour Together" })[0]!);
    fireEvent.click(screen.getByRole("button", { name: "Play Competitive Pour" }));
    fireEvent.click(screen.getByRole("button", { name: "Race a robot" }));
    expect(document.body.textContent).toContain("60-second score rush");
    expect(document.body.textContent).toContain("overpour");
    expect(document.body.textContent).toContain("underpour");
    expect(document.body.textContent).toContain("Serve early");
  });
});
