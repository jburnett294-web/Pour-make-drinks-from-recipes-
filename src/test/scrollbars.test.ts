import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const css = readFileSync("src/styles.css", "utf8");

it("gives every scrollable window and list the same thin bar", () => {
  expect(css).toMatch(/\*::-webkit-scrollbar \{ width: 8px; height: 8px; \}/);
  expect(css).toMatch(/\*::-webkit-scrollbar-track \{ background: transparent; \}/);
  expect(css).toMatch(/\*::-webkit-scrollbar-thumb \{[^}]*background:/);
  expect(css).toMatch(/html \{ scrollbar-width: thin;/);
});

it("lays the bar over the content instead of reserving a gutter", () => {
  // No scroll container pads or reserves space for its bar any more.
  expect(css).not.toMatch(/scrollbar-gutter:\s*stable/);
  for (const selector of [".community-top-rated .community-recipes", ".custom-pin-picker-list", ".side .recipe-list", ".profile-page"]) {
    const rule = css.split("\n").find((line) => line.trim().startsWith(selector) && line.includes("overflow-y: auto"));
    if (rule) expect(rule, selector).not.toContain("scrollbar-gutter");
  }
});

it("still scrolls the places that need it", () => {
  // Community is a page in the window now, so the window scrolls it; the board has its own bar.
  for (const selector of [".profile-page", ".community-top-rated .community-recipes", ".custom-pin-picker-list", ".custom-splashes"]) {
    expect(css, selector).toMatch(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^{]*\\{[^}]*overflow-y: auto`));
  }
  // The description field is the exception: a fixed box with its bar hidden.
  expect(css).toMatch(/\n  \.custom-description \{[^}]*overflow-y: hidden;/);
});

it("gives the ingredient list its own see-through bar, inside its edge", () => {
  const rule = css.match(/\n  \.custom-splashes \{ --custom-row[^}]*\}/)?.[0] ?? "";
  expect(rule).toContain("overflow-y: auto");
  expect(rule).toContain("scrollbar-color: color-mix(in srgb, var(--muted-foreground) 55%, transparent) transparent");
  // A strip down the right for the bar; the groups keep the column's left edge.
  expect(rule).toContain("padding: var(--custom-pad-t, 0) var(--custom-pad-r, 10px) var(--custom-pad-b, 0) var(--custom-pad-l, 0)");
  expect(css).toMatch(/\.custom-splashes::-webkit-scrollbar \{ width: 8px; \}/);
  expect(css).toMatch(/\.custom-splashes::-webkit-scrollbar-track \{[^}]*background: transparent/);
  expect(css).toMatch(/\.custom-splashes::-webkit-scrollbar-thumb \{[^}]*border-radius: 999px/);
});
