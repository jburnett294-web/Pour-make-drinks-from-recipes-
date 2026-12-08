import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";

const css = readFileSync(resolve(__dirname, "../styles.css"), "utf8");
const rule = (selector: string) => {
  const at = css.indexOf(`${selector} {`);
  return at === -1 ? "" : css.slice(at, css.indexOf("}", at) + 1);
};

it("keeps the category row as plain pills that wrap", () => {
  const row = rule(".all-drinks-inline .all-drinks-filters");
  expect(row).toContain("flex-wrap: wrap");
  expect(row).toContain("gap");

  const chip = rule(".all-drinks-inline .all-drinks-filters .chip");
  expect(chip).toContain("border-radius: 999px");
  expect(chip).toContain("min-height: 46px");
  // The remove button does not widen the pill.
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

it("sizes the add-a-category box to match the pills", () => {
  expect(rule(".category-new input")).toContain("min-height: 46px");
  expect(rule(".category-add")).toContain("min-height: 46px");
});
