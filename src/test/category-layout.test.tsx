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
  // The side room grows with the grid, so the dock bulge and the remove × never
  // reach the clip edge.
  expect(grid).toContain("padding: 6px max(12px, 4.5%)");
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

  const label = rule(".all-drinks-inline .all-drinks-filters .category-label");
  expect(label).toContain("overflow: visible");
  expect(label).toContain("white-space: normal");
  expect(label).not.toContain("text-overflow: ellipsis");
  const sub = rule(".all-drinks-inline .all-drinks-filters .category-sub");
  expect(sub).toContain("overflow: visible");
  expect(sub).toContain("white-space: normal");
  expect(sub).not.toContain("text-overflow: ellipsis");
});

it("extends a category's drinks inline as a borderless Droste 2-1 honeycomb", () => {
  const panel = rule(".book-expanded-panel");
  expect(panel).toContain("border: 0");
  expect(panel).toContain("background: transparent");
  expect(panel).toContain("screen-enter");
  expect(rule(".book-expanded-head")).toContain("justify-content: center");
  expect(rule(".book-expanded-head")).toContain("text-align: center");
  expect(rule(".book-expanded-title")).toContain("font-weight: 800");
  expect(css).not.toContain(".book-expanded-close");

  const list = rule(".all-drinks-inline .all-drink-recipes");
  expect(list).toContain("display: grid");
  expect(list).toContain("grid-template-columns: repeat(2, minmax(0, 1fr))");
  expect(list).toContain("overflow: visible");
  // The inset gives the lens room, so a grown bubble never loses its edge.
  expect(list).toContain("padding: 6px max(7px, 3.5%)");
  const entry = rule(".all-drinks-inline .all-drink-recipes .all-drink-entry");
  expect(entry).toContain("border-radius: 22px");
  // The drinks wear the same lens as the category and community honeycombs.
  expect(entry).toContain("scale: var(--lens, 1)");
  expect(entry).toContain("opacity: var(--fade, 1)");
  expect(entry).toContain("min-height: 58px");
  expect(entry).toContain("flex-direction: row");
  const glass = rule(".all-drinks-inline .all-drink-entry .all-drink-glass");
  expect(glass).toContain("border-radius: 50%");
  expect(glass).toContain("width: 32px");
  const title = rule(".all-drinks-inline .all-drink-entry .community-recipe-copy strong");
  expect(title).toContain("overflow: visible");
  expect(title).toContain("white-space: normal");
  expect(title).not.toContain("-webkit-line-clamp");
  expect(rule(".all-drinks-inline .all-drink-recipes .all-drink-entry:nth-child(3n)")).toContain("width: 78%");
  expect(rule(".all-drinks-inline .all-drink-recipes .all-drink-entry:last-of-type:nth-child(3n + 1)")).toContain("width: 78%");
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
