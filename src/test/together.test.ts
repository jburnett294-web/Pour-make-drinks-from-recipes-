import { afterEach, expect, it, vi } from "vitest";

import { DRINKS } from "@/lib/speed-pour";
import {
  emptyTogetherGlass,
  formatRaceTime,
  leaveTogetherRace,
  nextTogetherStep,
  pickTogetherIngredient,
  randomTogetherDrink,
  randomTogetherTarget,
  serveTogetherRace,
  shuffledTiles,
  togetherCounts,
  togetherRecipeParts,
  togetherTargetFromDrink,
  type TogetherRoom,
} from "@/lib/together";

const room: TogetherRoom = {
  code: "ABCD",
  host: { id: "host-1", name: "Jeremy" },
  guest: { id: "guest-1", name: "Sam" },
  startAt: 1_000,
  target: {
    name: "Lime Spritz",
    glass: "Highball glass",
    ingredients: [
      { name: "Lime juice", color: "#E1EDA0" },
      { name: "Soda water", color: "#DCEFF7" },
      { name: "Simple syrup", color: "#E9E2C6" },
      { name: "Mint", color: "#42A86B" },
    ],
  },
  tiles: [
    { name: "Lime juice", color: "#E1EDA0" },
    { name: "Soda water", color: "#DCEFF7" },
    { name: "Simple syrup", color: "#E9E2C6" },
    { name: "Mint", color: "#42A86B" },
    { name: "Cola", color: "#6B4A34" },
    { name: "Tonic water", color: "#DCEFF7" },
  ],
  picks: { host: ["Lime juice"], guest: [] },
  wrongs: { host: 1, guest: 0 },
  scores: { host: 15, guest: 10 },
  drinks: { host: 1, guest: 1 },
  penalties: { host: 3_000, guest: 0 },
  penaltyMs: 3_000,
  roundMs: 60_000,
  roundIndex: 1,
  now: 2_000,
  left: { host: false, guest: false },
  winner: null,
  you: "host",
};

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubFetch(payload: unknown) {
  const fetch = vi.fn(async () =>
    new Response(JSON.stringify(payload), {
      status: 200,
      headers: { "content-type": "application/json" },
    }),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

it("serves without sending a time", async () => {
  const fetch = stubFetch({ room, served: true, penaltyMs: 0, mistakeKind: null });
  const answer = await serveTogetherRace("ABCD");
  expect(answer.served).toBe(true);
  expect(answer.room.scores.host).toBe(15);
  const call = fetch.mock.calls[0] as unknown as [string, RequestInit];
  expect(JSON.parse(String(call[1].body))).toEqual({ code: "ABCD" });
});

it("sends only the tapped ingredient name and reads the mistake kind", async () => {
  const fetch = stubFetch({ room, correct: false, penaltyMs: 3_000, mistakeKind: "overpour" });
  const answer = await pickTogetherIngredient("ABCD", "Cola");
  expect(answer.correct).toBe(false);
  expect(answer.mistakeKind).toBe("overpour");
  const call = fetch.mock.calls[0] as unknown as [string, RequestInit];
  expect(JSON.parse(String(call[1].body))).toEqual({ code: "ABCD", ingredient: "Cola" });
});

it("empties the glass with a code and keeps the server in charge", async () => {
  const fetch = stubFetch({ room });
  await emptyTogetherGlass("ABCD");
  const call = fetch.mock.calls[0] as unknown as [string, RequestInit];
  expect(String(call[0])).toBe("/api/together/empty");
  expect(call[1].method).toBe("POST");
  expect(JSON.parse(String(call[1].body))).toEqual({ code: "ABCD" });
});

it("tells the server when a player backs out", async () => {
  const fetch = stubFetch({ ok: true, room: null });
  const left = await leaveTogetherRace("ABCD");
  expect(left).toBeNull();
  const call = fetch.mock.calls[0] as unknown as [string, RequestInit];
  expect(String(call[0])).toBe("/api/together/leave");
  expect(JSON.parse(String(call[1].body))).toEqual({ code: "ABCD" });
});

it("gives the next step in the build order", () => {
  expect(nextTogetherStep(room.target, [])).toBe("Lime juice");
  expect(nextTogetherStep(room.target, ["Lime juice"])).toBe("Soda water");
  expect(nextTogetherStep(room.target, ["Lime juice", "Soda water", "Simple syrup"])).toBe("Mint");
  expect(
    nextTogetherStep(room.target, ["Lime juice", "Soda water", "Simple syrup", "Mint"]),
  ).toBeNull();
  expect(nextTogetherStep(null, [])).toBeNull();
});

it("shuffles into a new list without changing the old one", () => {
  const tiles = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const before = [...tiles];
  // A fixed source makes the shuffle repeatable: no swap happens.
  const same = shuffledTiles(tiles, () => 0.999);
  expect(same).toEqual(before);
  expect(same).not.toBe(tiles);
  const moved = shuffledTiles(tiles, () => 0);
  expect([...moved].sort()).toEqual([...before].sort());
  expect(tiles).toEqual(before);
});

it("shows a race time in seconds with one decimal", () => {
  expect(formatRaceTime(12_400)).toBe("12.4 s");
  expect(formatRaceTime(0)).toBe("0.0 s");
  expect(formatRaceTime(987)).toBe("1.0 s");
  expect(formatRaceTime(null)).toBe("—");
  expect(formatRaceTime(undefined)).toBe("—");
});

it("turns an order book drink into a target with repeated pours", () => {
  const cherry = DRINKS.find((drink) => drink.id === "whiskey-cherry")!;
  const target = togetherTargetFromDrink(cherry);
  expect(target.name).toBe("Whiskey Cherry");
  expect(target.glass).toBe("Rocks glass");
  expect(target.ingredients.map((item) => item.name)).toEqual(["Whiskey", "Whiskey", "Cherry"]);
  expect(togetherCounts(target)).toEqual({ Whiskey: 2, Cherry: 1 });

  const start = togetherRecipeParts(target, []);
  expect(start.map((part) => [part.name, part.count, part.done, part.left, part.next])).toEqual([
    ["Whiskey", 2, 0, 2, true],
    ["Cherry", 1, 0, 1, false],
  ]);
  const one = togetherRecipeParts(target, ["Whiskey"]);
  expect(one[0]).toMatchObject({ done: 1, left: 1, next: true });
  const two = togetherRecipeParts(target, ["Whiskey", "Whiskey"]);
  expect(two[0]).toMatchObject({ done: 2, left: 0, next: false });
  expect(two[1]).toMatchObject({ done: 0, left: 1, next: true });
});

it("picks a random drink and never repeats the last one", () => {
  const first = randomTogetherDrink(undefined, () => 0);
  const next = randomTogetherDrink(first.name, () => 0);
  expect(next.name).not.toBe(first.name);
  expect(randomTogetherTarget(first.name, () => 0).name).not.toBe(first.name);
});

it("gives every order book drink a target of two to seven pours", () => {
  for (const drink of DRINKS) {
    const target = togetherTargetFromDrink(drink);
    expect(target.ingredients.length).toBeGreaterThanOrEqual(2);
    expect(target.ingredients.length).toBeLessThanOrEqual(7);
    expect(togetherRecipeParts(target, []).length).toBe(drink.parts.length);
  }
});
