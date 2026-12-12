import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";

const css = readFileSync(resolve(__dirname, "../styles.css"), "utf8");
const rule = (selector: string) => {
  const at = css.indexOf(`${selector} {`);
  return at === -1 ? "" : css.slice(at, css.indexOf("}", at) + 1);
};

it("keeps the categories in the app's honeycomb, with no sideways rail", () => {
  const grid = rule(".all-drinks-bubbles");
  expect(grid).toContain("display: grid");
  expect(grid).toContain("grid-template-columns: repeat(2, minmax(0, 1fr))");
  expect(grid).toContain("gap: 10px");
  // Two bubbles, then one wide bubble centered under them.
  expect(rule(".all-drinks-bubbles .category-chip-wrap:nth-child(3n)")).toContain("grid-column: 1 / -1");
  expect(rule(".all-drinks-bubbles .category-chip-wrap:nth-child(3n)")).toContain("justify-self: center");
  expect(rule(".all-drinks-bubbles .category-chip-wrap:nth-child(3n)")).toContain("width: 78%");
  expect(rule(".all-drinks-bubbles .category-chip-wrap:last-child:nth-child(3n + 1)")).toContain("width: 78%");
  // The scrolling rail and its add shortcut are gone.
  expect(grid).not.toContain("overflow-x: auto");
  expect(grid).not.toContain("scroll-snap-type");
  expect(css).not.toContain(".category-add-jump");
  // The add box is a sibling under the grid, not a cell in it.
  expect(rule(".all-drinks-bubbles .category-new")).toBe("");

  const chip = rule(".all-drinks-inline .all-drinks-filters .chip");
  expect(chip).toContain("border-radius: 22px");
  expect(chip).toContain("min-height: 58px");
  expect(chip).toContain("background: var(--card)");
  expect(chip).toContain("color: var(--foreground)");
  expect(rule(".all-drinks-inline .all-drinks-filters .chip[aria-pressed=\"true\"]")).toContain("background: var(--foreground)");
  // The remove button does not widen the bubble.
  expect(chip).not.toContain("padding-right: 30px");
});

it("shows a category's drinks under its honeycomb bubble", () => {
  // The bubble is the screen's heading, in the app's ink-on-light theme.
  const bubble = rule(".book-category-bubble");
  expect(bubble).toContain("background: var(--foreground)");
  expect(bubble).toContain("color: var(--background)");
  expect(bubble).toContain("border-radius: 24px");
  expect(rule(".book-category-bubble .category-label")).toContain("font-weight: 800");
  // The list screen enters with a short expand from the menu.
  expect(rule(".custom-menu.book-list-open")).toContain("display: flex");
  expect(rule(".custom-menu.book-list-open")).toContain("screen-enter");
  // The back button returns to the honeycomb menu, at the app's 44px tap size.
  expect(rule(".book-back")).toContain("border-radius: 999px");
  expect(rule(".book-back")).toContain("min-height: 44px");
});

it("keeps a category's remove button visible on a touch screen", () => {
  expect(css).toContain("@media (hover: none), (pointer: coarse)");
  expect(css).toContain(".category-chip-wrap .category-remove { opacity: 1; pointer-events: auto; }");
});

it("hides the remove button until the chip is hovered or focused", () => {
  expect(rule(".category-chip-wrap .category-remove")).toContain("opacity: 0");
  const shown = css.slice(css.indexOf(".category-chip-wrap:hover .category-remove"));
  expect(shown.slice(0, 220)).toContain("opacity: 1");
  // The button's own rule is the one declaring its box, just outside the pill.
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
