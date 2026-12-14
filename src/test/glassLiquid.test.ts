import { expect, it } from "vitest";

import { glassById, liquidClipPath } from "@/lib/glasses";

it("moves the real bowl path onto the liquid box", () => {
  // The coupe is round: the curve must stay in the clip, not a straight polygon.
  expect(liquidClipPath(glassById("coupe"))).toBe(
    "M7,0 H93 C93,60 78,100 50,100 C22,100 7,60 7,0 Z",
  );
  expect(liquidClipPath(glassById("rocks"))).toBe("M8,0 H92 L86,100 H14 Z");
});

it("keeps the round wine bowl and its full height", () => {
  const path = liquidClipPath(glassById("wine"));
  expect(path).toContain("C");
  expect(path.startsWith("M20,0")).toBe(true);
  expect(path.endsWith("Z")).toBe(true);
});
