import { describe, expect, it } from "vitest";

import {
  addMistakePenalty,
  classifyPour,
  classifyServe,
  DRINK_POINTS,
  formatGameClock,
  GAME_DURATION_MS,
  isDrinkComplete,
  isRoundOver,
  MISTAKE_POINT_PENALTY,
  MISTAKE_TIME_PENALTY_MS,
  mistakeMessage,
  PERFECT_DRINK_BONUS,
  pointsForDrink,
  scoreAfterMistake,
  timeLeftMs,
} from "@/lib/game-rules";
import { POINTS } from "@/lib/points";

const target = {
  ingredients: [{ name: "Whiskey" }, { name: "Whiskey" }, { name: "Cherry" }],
};

describe("one-minute game rules", () => {
  it("runs for 60 seconds and prices mistakes at 3 seconds and 5 points", () => {
    expect(GAME_DURATION_MS).toBe(60_000);
    expect(MISTAKE_TIME_PENALTY_MS).toBe(3_000);
    expect(MISTAKE_POINT_PENALTY).toBe(5);
    expect(DRINK_POINTS).toBe(POINTS.casual);
    expect(DRINK_POINTS + PERFECT_DRINK_BONUS).toBe(POINTS["casual-perfect"]);
  });

  it("takes time off the round clock and never goes below zero", () => {
    const end = 60_000;
    expect(isRoundOver(end, 10_000, 0)).toBe(false);
    expect(timeLeftMs(end, 10_000, 0)).toBe(50_000);
    expect(timeLeftMs(end, 10_000, addMistakePenalty(0))).toBe(47_000);
    expect(timeLeftMs(end, 59_000, 3_000)).toBe(0);
    expect(isRoundOver(end, 59_000, 3_000)).toBe(true);
    expect(formatGameClock(60_000)).toBe("1:00");
    expect(formatGameClock(59_001)).toBe("1:00");
    expect(formatGameClock(59_000)).toBe("0:59");
    expect(formatGameClock(0)).toBe("0:00");
  });

  it("takes points off the board and never goes below zero", () => {
    expect(scoreAfterMistake(20)).toBe(15);
    expect(scoreAfterMistake(5)).toBe(0);
    expect(scoreAfterMistake(0)).toBe(0);
  });

  it("pays base points for a drink and a bonus for a clean drink", () => {
    expect(pointsForDrink(0)).toBe(15);
    expect(pointsForDrink(1)).toBe(10);
    expect(pointsForDrink(4)).toBe(10);
  });

  it("classifies an ordered pour as correct, wrong or overpour", () => {
    expect(classifyPour(target, [], "Whiskey", true)).toBe("correct");
    expect(classifyPour(target, ["Whiskey"], "Whiskey", true)).toBe("correct");
    expect(classifyPour(target, [], "Cherry", true)).toBe("wrong");
    expect(classifyPour(target, [], "Mint", true)).toBe("wrong");
    expect(classifyPour(target, ["Whiskey", "Whiskey"], "Whiskey", true)).toBe("overpour");
    expect(classifyPour(target, ["Whiskey", "Whiskey"], "Cherry", true)).toBe("correct");
  });

  it("lets Speed Pour take any order but still catches overpours and wrong items", () => {
    expect(classifyPour(target, [], "Cherry", false)).toBe("correct");
    expect(classifyPour(target, ["Cherry"], "Whiskey", false)).toBe("correct");
    expect(classifyPour(target, ["Cherry"], "Cherry", false)).toBe("overpour");
    expect(classifyPour(target, [], "Mint", false)).toBe("wrong");
  });

  it("treats an incomplete serve as an underpour", () => {
    expect(classifyServe(target, [], true)).toBe("underpour");
    expect(classifyServe(target, ["Whiskey"], true)).toBe("underpour");
    expect(classifyServe(target, ["Whiskey", "Cherry", "Whiskey"], true)).toBe("underpour");
    expect(classifyServe(target, ["Whiskey", "Whiskey", "Cherry"], true)).toBe("complete");
    expect(isDrinkComplete(target, ["Cherry", "Whiskey", "Whiskey"], false)).toBe(true);
  });

  it("names the mistake and both costs in the banner", () => {
    expect(mistakeMessage("wrong")).toBe("Wrong ingredient! -3 seconds and -5 points.");
    expect(mistakeMessage("overpour")).toBe("Overpour! -3 seconds and -5 points.");
    expect(mistakeMessage("underpour")).toBe("Underpour! -3 seconds and -5 points.");
  });
});
