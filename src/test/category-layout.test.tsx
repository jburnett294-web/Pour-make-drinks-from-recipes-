import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";

const css = readFileSync(resolve(__dirname, "../styles.css"), "utf8");
const rule = (selector: string) => {
  const at = css.indexOf(`${selector} {`);
  return at === -1 ? "" : css.slice(at, css.indexOf("}", at) + 1);
};

it("keeps the category bubbles in a honeycomb in the app's theme", () => {
  const row = rule(".all-drinks-bubbles");
  expect(row).toContain("display: grid");
  expect(row).toContain("grid-template-columns: repeat(2, minmax(0, 1fr))");
  expect(row).toContain("gap: 10px");
  // Every third bubble spans the row and sits in the middle.
  expect(rule(".all-drinks-bubbles .category-chip-wrap:nth-child(3n)")).toContain("grid-column: 1 / -1");
  expect(rule(".all-drinks-bubbles .category-chip-wrap:last-child:nth-child(3n + 1)")).toContain("justify-self: center");

  const chip = rule(".all-drinks-inline .all-drinks-filters .chip");
  expect(chip).toContain("border-radius: 22px");
  expect(chip).toContain("min-height: 58px");
  // The bubbles wear the app's card and ink colors.
  expect(chip).toContain("background: var(--card)");
  expect(chip).toContain("color: var(--foreground)");
  expect(rule(".all-drinks-inline .all-drinks-filters .chip[aria-pressed=\"true\"]")).toContain("background: var(--foreground)");
  // The remove button does not widen the bubble.
  expect(chip).not.toContain("padding-right: 30px");
});

it("hides the remove button until the chip is hovered or focused", () => {
  expect(rule(".category-chip-wrap .category-remove")).toContain("opacity: 0");
  const shown = css.slice(css.indexOf(".category-chip-wrap:hover .category-remove"));
  expect(shown.slice(0, 220)).toContain("opacity: 1");
  // It hangs just outside the pill.
  // The button's own rule is the one declaring its box.
  const at = css.lastIndexOf("position: absolute; top: -5px; right: -5px");
  expect(at).toBeGreaterThan(-1);
  const button = css.slice(css.lastIndexOf(".category-remove {", at), css.indexOf("}", at) + 1);
  expect(button).toContain("position: absolute");
  expect(button).toContain("right: -5px");
});

it("sizes the add-a-category box as a pill", () => {
  expect(rule(".category-new input")).toContain("min-height: 46px");
  expect(rule(".category-add")).toContain("min-height: 46px");
});
