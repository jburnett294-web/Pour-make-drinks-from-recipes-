import { describe, expect, it } from "vitest";

import { PLAYGROUND_DRINK, cleanSearch, showsPlayground } from "@/lib/pour-view";

describe("the playground is the home screen", () => {
  it("shows the playground when the address bar names no drink", () => {
    expect(showsPlayground(PLAYGROUND_DRINK)).toBe(true);
    expect(cleanSearch(PLAYGROUND_DRINK, "all")).toEqual({});
  });

  it("shows the playground for a drink the app does not have", () => {
    expect(showsPlayground("no-such-drink")).toBe(true);
  });

  it("keeps a drink page as its own address instead of the home default", () => {
    expect(cleanSearch("dirtycherrycola", "all")).toEqual({ drink: "dirtycherrycola" });
    expect(showsPlayground("dirtycherrycola")).toBe(false);
  });

  it("keeps a chosen category while dropping back to the playground", () => {
    expect(cleanSearch(PLAYGROUND_DRINK, "sweet")).toEqual({ filter: "sweet" });
    expect(showsPlayground(cleanSearch(PLAYGROUND_DRINK, "sweet").drink ?? PLAYGROUND_DRINK)).toBe(true);
  });
});
