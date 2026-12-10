import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";

// The phone rules live in one media block; this guards the sizes that overflowed a
// 390px screen (the Community board kept its desktop card height and heading size).
const css = readFileSync(resolve(__dirname, "../styles.css"), "utf8");

const phoneBlock = (() => {
  const start = css.indexOf("@media (max-width: 760px) {");
  let depth = 0;
  for (let i = css.indexOf("{", start); i < css.length; i += 1) {
    if (css[i] === "{") depth += 1;
    if (css[i] === "}") {
      depth -= 1;
      if (depth === 0) return css.slice(start, i + 1);
    }
  }
  return "";
})();

const rule = (selector: string) => {
  const at = phoneBlock.indexOf(selector);
  return at === -1 ? "" : phoneBlock.slice(at, phoneBlock.indexOf("}", at) + 1);
};

it("fits the Community screen inside a phone width", () => {
  expect(phoneBlock).toContain(".community-screen {");
  // Side padding plus the card's own must leave room at 390px.
  expect(rule(".community-screen {")).toContain("padding:");
  expect(rule(".community-screen {")).toContain("12px");
  // The board fills the height the content column has left and scrolls inside it.
  expect(phoneBlock).toContain(".community-screen { display: flex; flex-direction: column; min-height: 0; }");
  expect(phoneBlock).toContain(".community-top-rated { display: flex; flex: 1; flex-direction: column; min-height: 0; margin-bottom: 0; }");
  expect(rule(".community-top-rated .community-recipes {")).toContain("flex: 1 1 auto");
  expect(rule(".community-top-rated .community-recipes {")).toContain("min-height: 180px");
  // Five cards tall, then the board scrolls inside itself.
  expect(rule(".community-top-rated .community-recipes {")).toContain("max-height: 458px");
  // Cards are shorter than the desktop 108px and never force a wider row.
  expect(rule(".community-top-recipe {")).toContain("86px");
  expect(rule(".community-top-recipe {")).toContain("min-width: 0");
  // Tap targets stay at least 40px.
  expect(rule(".like-drink {")).toContain("width: 42px");
  expect(rule(".download-drink {")).toContain("width: 42px");
  // The category chips are there too, sized for a thumb.
  expect(rule(".community-sort-chip {")).toContain("36px");
});

it("fits the recipe book inside a phone height and scrolls its list", () => {
  expect(phoneBlock).toContain(".all-drinks-inline { height: calc(100dvh - 52px); min-height: 620px; }");
  expect(rule(".all-drinks-inline .custom-screen {")).toContain("height: 100%");
  expect(rule(".all-drinks-inline .custom-menu {")).toContain("min-height: 0");
  expect(rule(".all-drinks-inline .all-drink-recipes {")).toContain("flex: 1 1 auto");
  expect(rule(".all-drinks-inline .all-drink-recipes {")).toContain("overflow-y: auto");
});
