import { afterEach, expect, it, vi } from "vitest";

import {
  emptyTogetherGlass,
  formatRaceTime,
  leaveTogetherRace,
  nextTogetherStep,
  pickTogetherIngredient,
  serveTogetherRace,
  shuffledTiles,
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
  penaltyMs: 1_500,
  now: 2_000,
  served: { host: null, guest: null },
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
  const fetch = stubFetch({ room });
  await serveTogetherRace("ABCD");
  const call = fetch.mock.calls[0] as unknown as [string, RequestInit];
  expect(JSON.parse(String(call[1].body))).toEqual({ code: "ABCD" });
});

it("sends only the tapped ingredient name", async () => {
  const fetch = stubFetch({ room, correct: false, penaltyMs: 1_500 });
  const answer = await pickTogetherIngredient("ABCD", "Cola");
  expect(answer.correct).toBe(false);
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
