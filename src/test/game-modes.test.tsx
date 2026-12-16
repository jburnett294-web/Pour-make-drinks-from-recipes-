import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PourApp } from "@/components/pour/PourApp";
import { TogetherTileBar } from "@/components/pour/TogetherBar";
import { LiveGlass } from "@/components/pour/TogetherGlass";
import { BAR_BY_ID, DRINKS, orderWeight } from "@/lib/speed-pour";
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

/** Pick one order book drink from the weighted random pool. */
function pickOrderDrink(id: string) {
  const index = DRINKS.findIndex((drink) => drink.id === id);
  let before = 0;
  let total = 0;
  DRINKS.forEach((drink, at) => {
    const weight = orderWeight(drink);
    if (at < index) before += weight;
    total += weight;
  });
  vi.spyOn(Math, "random").mockReturnValue((before + orderWeight(DRINKS[index]!) / 2) / total);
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

  it("shows a garnish as fruit on the glass, not as a liquid layer", () => {
    vi.useFakeTimers();
    // Pick Whiskey Cherry (two whiskey, one cherry) from the weighted order book.
    pickOrderDrink("whiskey-cherry");
    renderApp();
    openRobotRace();

    expect(document.querySelector(".sp-ticket-drink")?.textContent).toBe("Whiskey Cherry");
    expect(document.querySelector(".sp-stage .sp-glass-slot .sp-glass-wrap")).toBeTruthy();

    // Add the cherry first. It rests on the glass and does not add a liquid layer.
    fireEvent.click(screen.getByRole("button", { name: "Add Cherry" }));
    expect(document.querySelectorAll(".sp-glass-wrap .sp-layer")).toHaveLength(0);
    expect(document.querySelector('.sp-garnish[data-garnish="cherry"]')).toBeTruthy();
    // Serve early stays inside the stage, so the bar rows never move.
    expect(document.querySelector(".sp-stage .sp-early")?.textContent).toBe("Serve early");

    // The two whiskey pours make two liquid layers; the cherry is still a garnish.
    const whiskey = screen.getByRole("button", { name: "Pour Whiskey" });
    fireEvent.click(whiskey);
    fireEvent.click(whiskey);
    const layers = Array.from(document.querySelectorAll(".sp-glass-wrap .sp-layer"));
    expect(layers).toHaveLength(2);
    expect(layers.map((layer) => layer.getAttribute("fill"))).toEqual([
      BAR_BY_ID.whiskey.color,
      BAR_BY_ID.whiskey.color,
    ]);
    expect(document.querySelectorAll(".sp-glass-wrap .sp-garnish")).toHaveLength(1);
    expect(document.querySelector(".sp-callout")?.textContent).toContain("Served! +15 points");
  });

  it("shows a Pour Together garnish as fruit on the glass, not as a liquid layer", () => {
    render(
      <LiveGlass
        glass="Highball glass"
        picks={[
          { name: "Gin", color: BAR_BY_ID.gin.color },
          { name: "Tonic", color: BAR_BY_ID.tonic.color },
          { name: "Lime wedge", color: BAR_BY_ID.lime_wedge.color },
        ]}
        total={4}
        name="You"
        note="3 of 4"
        active
      />,
    );

    // Only gin and tonic fill the glass; the lime wedge sits on the rim.
    expect(document.querySelectorAll(".together-pour span")).toHaveLength(2);
    expect((document.querySelector(".together-pour") as HTMLElement).style.height).toBe("50%");
    expect(document.querySelectorAll(".together-garnish")).toHaveLength(1);
    expect(document.querySelector(".together-garnish")?.getAttribute("data-garnish")).toBe("lime_wedge");
  });

  it("puts the full core bar on three sideways-scrolling shelves", () => {
    vi.useFakeTimers();
    renderApp();
    openRobotRace();
    const shelves = Array.from(document.querySelectorAll<HTMLElement>(".sp-row"));
    expect(shelves).toHaveLength(3);
    expect(shelves.map((shelf) => shelf.querySelectorAll(".sp-item").length)).toEqual([14, 14, 8]);
    expect(document.querySelectorAll(".sp-item")).toHaveLength(36);
    const bottles = shelves[0]!;
    bottles.scrollLeft = 0;
    fireEvent.wheel(bottles, { deltaY: 80, deltaX: 0 });
    expect(bottles.scrollLeft).toBe(80);
  });

  it("puts the full core bar on the Pour Together shelves", () => {
    render(<TogetherTileBar picks={[]} wrong={null} onPick={() => {}} />);
    const bar = screen.getByRole("group", { name: "Ingredients" });
    const shelves = Array.from(bar.querySelectorAll<HTMLElement>(".together-tile-row"));
    expect(shelves).toHaveLength(3);
    expect(shelves.map((shelf) => shelf.querySelectorAll("button").length)).toEqual([14, 14, 8]);
    expect(bar.querySelectorAll("button")).toHaveLength(36);
    const bottles = shelves[0]!;
    bottles.scrollLeft = 0;
    fireEvent.wheel(bottles, { deltaY: 80, deltaX: 0 });
    expect(bottles.scrollLeft).toBe(80);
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
    expect(document.body.textContent).toContain("matches your pace after your first three drinks");
  });

  it("shows how many pours each bar item needs in the robot race", () => {
    vi.useFakeTimers();
    pickOrderDrink("whiskey-cherry");
    renderApp();
    openRobotRace();

    const whiskey = screen.getByRole("button", { name: "Pour Whiskey" });
    const cherry = screen.getByRole("button", { name: "Add Cherry" });
    expect(whiskey.querySelector(".sp-item-need")?.textContent).toBe("×2");
    expect(cherry.querySelector(".sp-item-need")).toBeNull();

    fireEvent.click(whiskey);
    expect(whiskey.querySelector(".sp-item-need")?.textContent).toBe("1/2");
    expect(whiskey.classList.contains("part")).toBe(true);

    fireEvent.click(whiskey);
    expect(whiskey.querySelector(".sp-item-need")).toBeNull();
    expect(whiskey.querySelector(".sp-item-done")?.textContent).toBe("✓");
    expect(whiskey.classList.contains("done")).toBe(true);
  });

  it("scales the robot's speed from the player's first three drinks", () => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    renderApp();
    openRobotRace();

    // Three instant clean drinks set the robot to the fastest pace.
    for (let order = 0; order < 3; order += 1) {
      pourTicket();
      expect(document.querySelector(".sp-callout")?.textContent).toContain("Served! +15 points");
      act(() => {
        vi.advanceTimersByTime(900);
      });
    }
    expect(document.querySelector(".sp-scorebar")?.textContent).toContain("You 45");

    const pours = Array.from(document.querySelectorAll(".sp-chip")).reduce((sum, chip) => {
      const label = chip.getAttribute("aria-label") ?? "";
      const left = label.includes("done") ? 0 : Number(/(\d+) left/.exec(label)?.[1] ?? 0);
      return sum + left;
    }, 0);
    // At 650 ms a pour: read 676 ms plus 657 ms for each extra pour.
    const fastServeAt = 676 + (pours - 1) * 657;
    act(() => {
      vi.advanceTimersByTime(fastServeAt + 150);
    });
    expect(document.querySelector(".sp-rival.is-served")).toBeTruthy();
    expect(document.querySelector(".sp-scorebar")?.textContent).toMatch(/You 45 · \S+ 10/);
  });
});
