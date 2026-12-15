import { beforeEach, describe, expect, it } from "vitest";

import {
  canAfford,
  casualKind,
  emptyWallet,
  EARN_LABEL,
  loadGuestWallet,
  newEventId,
  POINTS,
  pointsFor,
  pointsShort,
  RECIPE_PRICE,
  saveGuestWallet,
  walletAfterBuy,
  walletAfterEarn,
  walletAfterScore,
} from "@/lib/points";

beforeEach(() => {
  localStorage.clear();
});

describe("points economy", () => {
  it("prices every recipe at 100 points, the same for all", () => {
    expect(RECIPE_PRICE).toBe(100);
  });

  it("keeps a fun, easy ratio between earning and buying", () => {
    // Ten casual drinks, four robot wins or two online wins buy one recipe.
    expect(RECIPE_PRICE).toBe(POINTS.casual * 10);
    expect(RECIPE_PRICE).toBe(POINTS["robot-win"] * 4);
    expect(RECIPE_PRICE).toBe(POINTS["online-win"] * 2);
    expect(POINTS["casual-perfect"]).toBeGreaterThan(POINTS.casual);
    expect(POINTS["online-win"]).toBeGreaterThan(POINTS["robot-win"]);
    expect(POINTS["robot-win"]).toBeGreaterThan(POINTS["robot-loss"]);
  });

  it("names every reward", () => {
    for (const kind of Object.keys(POINTS) as (keyof typeof POINTS)[]) {
      expect(pointsFor(kind)).toBe(POINTS[kind]);
      expect(EARN_LABEL[kind].length).toBeGreaterThan(3);
    }
  });

  it("gives the perfect casual reward only when no tap was wrong", () => {
    expect(casualKind(0)).toBe("casual-perfect");
    expect(pointsFor(casualKind(0))).toBe(15);
    expect(casualKind(1)).toBe("casual");
    expect(pointsFor(casualKind(3))).toBe(10);
  });

  it("tells when a wallet can afford a recipe and how many points are missing", () => {
    expect(canAfford(99)).toBe(false);
    expect(canAfford(100)).toBe(true);
    expect(canAfford(250)).toBe(true);
    expect(pointsShort(0)).toBe(100);
    expect(pointsShort(65)).toBe(35);
    expect(pointsShort(100)).toBe(0);
    expect(pointsShort(180)).toBe(0);
  });

  it("adds game points to the balance and the game earnings", () => {
    const start = emptyWallet();
    const after = walletAfterEarn(walletAfterEarn(start, "casual"), "robot-win");
    expect(after.points).toBe(35);
    expect(after.fromGames).toBe(35);
    expect(after.fromSales).toBe(0);
    // The old wallet is untouched.
    expect(start.points).toBe(0);
  });

  it("adds a one-minute round score to the wallet, once", () => {
    const start = emptyWallet();
    const after = walletAfterScore(start, 47);
    expect(after.points).toBe(47);
    expect(after.fromGames).toBe(47);
    expect(walletAfterScore(after, 0).points).toBe(47);
    expect(walletAfterScore(after, -10).points).toBe(47);
    expect(start.points).toBe(0);
  });

  it("takes the price once and records the recipe as bought", () => {
    const rich = { ...emptyWallet(), points: 240, fromGames: 240 };
    const bought = walletAfterBuy(rich, "cloud-limeade");
    expect(bought?.points).toBe(140);
    expect(bought?.bought).toEqual(["cloud-limeade"]);
    // The same recipe cannot be bought twice.
    expect(walletAfterBuy(bought!, "cloud-limeade")).toBeNull();
    // A second recipe takes the same price.
    const second = walletAfterBuy(bought!, "cloud-spritz");
    expect(second?.points).toBe(40);
    expect(second?.bought).toEqual(["cloud-limeade", "cloud-spritz"]);
  });

  it("refuses a purchase when the wallet is short", () => {
    expect(walletAfterBuy({ ...emptyWallet(), points: 99 }, "cloud-x")).toBeNull();
    expect(walletAfterBuy({ ...emptyWallet(), points: 100 }, "cloud-x")?.points).toBe(0);
  });

  it("keeps a guest wallet in this browser", () => {
    expect(loadGuestWallet()).toEqual(emptyWallet());
    saveGuestWallet({ points: 155, bought: ["cloud-a", "cloud-b"], fromGames: 255, fromSales: 0 });
    expect(loadGuestWallet()).toEqual({
      points: 155,
      bought: ["cloud-a", "cloud-b"],
      fromGames: 255,
      fromSales: 0,
    });
  });

  it("reads a broken guest wallet as empty", () => {
    localStorage.setItem("pourPoints", "lots");
    localStorage.setItem("pourBought", "not json");
    localStorage.setItem("pourPointsGames", "-40");
    expect(loadGuestWallet()).toEqual(emptyWallet());
  });

  it("makes a new reward id each time", () => {
    const first = newEventId("casual", () => 0.123456);
    const second = newEventId("casual", () => 0.654321);
    expect(first).toMatch(/^casual-[a-z0-9]+-[a-z0-9]{6}$/);
    expect(first).not.toBe(second);
  });
});
