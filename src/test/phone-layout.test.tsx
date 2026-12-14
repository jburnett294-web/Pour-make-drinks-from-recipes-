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

const baseRule = (selector: string) => {
  const at = css.indexOf(`${selector} {`);
  return at === -1 ? "" : css.slice(at, css.indexOf("}", at) + 1);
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
  // Three honeycomb rows show at 360, then the board scrolls inside itself.
  expect(rule(".community-top-rated .community-recipes {")).toContain("max-height: 458px");
  // Each bubble is a compact card, so two fit a phone width.
  expect(rule(".community-top-rated .community-made-row {")).toContain("border-radius: 18px");
  expect(rule(".community-avatar {")).toContain("30px");
  // The sort note goes, so three honeycomb rows stay in view.
  expect(rule(".community-top-rated .community-section-note {")).toContain("display: none");
  // The action pills stay at 32px tall, side by side under the note.
  expect(rule(".community-top-rated .community-row-actions .like-drink,")).toContain("height: 32px");
  // Tap targets stay at least 40px.
  expect(rule(".like-drink {")).toContain("width: 42px");
  expect(rule(".download-drink {")).toContain("width: 42px");
  // The category chips are there too, sized for a thumb.
  expect(rule(".community-sort-chip {")).toContain("36px");
});

it("lights no rail chip from a leftover hover", () => {
  // A thumb leaves no hover behind, and Chrome can leave one on the icon you just
  // left. Only a hovering pointer may light a chip, so the rail marks one screen.
  expect(phoneBlock).toMatch(/@media \(hover: hover\) \{\s*\.side \.filters \.chip:hover/);
  expect(css).toMatch(/@media \(hover: hover\) and \(pointer: fine\) \{\s*\.custom-home:hover/);
  expect(css).toMatch(/@media \(hover: hover\) and \(pointer: fine\) \{\s*\.profile-button:hover/);
});

it("keeps the rail chip of the open screen lit", () => {
  // A phone tap leaves no hover behind, so the pressed chip must stay filled:
  // the phone block may not paint it back as a plain card.
  expect(baseRule('.chip[aria-pressed="true"]')).toContain("background: var(--foreground)");
  expect(phoneBlock).not.toContain('.side .filters .chip[aria-pressed="true"] { background: var(--card)');
});

it("pins every screen to the phone frame", () => {
  const frame = rule("&.frame-open {");
  expect(frame).toContain("position: fixed");
  expect(frame).toContain("overflow: hidden");
  // The frame starts below the status bar and ends above the phone's gesture bar.
  expect(frame).toContain("env(safe-area-inset-top, 0px)");
  expect(frame).toContain("env(safe-area-inset-bottom, 0px)");
  // A drink gets one more row for the line between the rail and the panel.
  expect(rule("&.frame-open.drink-open {")).toContain("8px auto minmax(0, 1fr)");
  // The rail scrolls on its own, inside the frame.
  expect(rule("&.frame-open .side {")).toContain("overflow-y: auto");
});

it("holds each screen's header still and scrolls only its content", () => {
  // The open screen fills the frame's second row.
  const screen = rule("&.frame-open .all-drinks-inline,");
  expect(screen).toContain("height: 100%");
  expect(screen).toContain("overflow: hidden");
  // The book.
  expect(rule("&.frame-open .all-drinks-inline .all-drink-recipes {")).toContain("min-height: 0");
  // Community.
  expect(rule("&.frame-open .community-top-rated .community-recipes {")).toContain("max-height: none");
  // The playground.
  expect(rule("&.frame-open .custom-inline .custom-controls {")).toContain("overflow-y: auto");
  // A drink.
  expect(rule("&.frame-open .main {")).toContain("grid-template-rows: auto minmax(0, 1fr)");
  expect(rule("&.frame-open .main > .panel {")).toContain("overflow-y: auto");
});

it("keeps the phone book in a honeycomb menu with a scrolling drinks screen", () => {
  // The categories are a two-column honeycomb, not a sideways rail.
  const bubbles = baseRule(".all-drinks-bubbles");
  expect(bubbles).toContain("display: grid");
  expect(bubbles).toContain("repeat(2, minmax(0, 1fr))");
  // The side room grows with the honeycomb, so the dock bulge never reaches the clip edge.
  expect(bubbles).toContain("padding: 6px max(12px, 4.5%)");
  expect(css).toContain(".all-drinks-bubbles .category-chip-wrap:nth-child(3n)");
  expect(css).toContain("justify-self: center; width: 78%;");
  expect(css).not.toContain(".category-add-jump");
  // A category's drinks fill the frame, and the list scrolls inside it.
  expect(rule("&.frame-open .all-drinks-inline .book-list-open {")).toContain("flex: 1 1 auto");
  // A sideways swipe cannot pan the book: its dock only grows bubbles in place.
  expect(rule("&.frame-open .all-drinks-inline .custom-menu {")).toContain("overflow-x: hidden");
  // The menu keeps its intro line, so the two-screen flow is explained on a phone.
  expect(css).not.toContain("&.frame-open .all-drinks-inline .custom-heading span { display: none; }");
  // The community board still uses the honeycomb, with the centered bubble at 78%.
  expect(css).toContain(".community-top-rated .community-made-row:nth-child(3n),");
  expect(css).toContain("justify-self: center; width: 78%;");
  // It wears the book's dock too: a scroll-only scale and edge fade.
  expect(css).toContain(".community-top-rated .community-recipes.has-overflow {");
  expect(css).toContain("transform: scale(var(--lens, 1))");
  // The docked bubble stays inside the parent menu, so no corner gets clipped.
  const boardCss = css.slice(
    css.indexOf(".community-top-rated .community-recipes {"),
    css.indexOf("}", css.indexOf(".community-top-rated .community-recipes {")),
  );
  // The side room grows with the board, so the dock bulge never reaches the clip edge.
  expect(boardCss).toContain("padding: 6px max(7px, 3.5%)");
  expect(boardCss).not.toContain("-12px");
  // Long shared names get three lines, so none ends in a cut-off word.
  expect(css).toContain("-webkit-line-clamp: 3");
});

it("keeps short phones usable", () => {
  // The floor keeps rows in reach; the menu scrolls when they cannot all fit.
  expect(rule("&.frame-open .all-drinks-inline .custom-menu {")).toContain("overflow-y: auto");
  expect(rule("&.frame-open .community-menu {")).toContain("overflow-y: auto");
  // The profile floats as a short card: it hugs its content and stops inside the frame.
  const profile = rule("&.frame-open .profile-page {");
  expect(profile).toContain("bottom: auto");
  expect(profile).toContain("max-height: calc(100% - 16px)");
  // The scrolling rail cannot hold its + menu, so the menu is fixed in the content column.
  const picker = rule("&.frame-open .custom-pin-picker {");
  expect(picker).toContain("position: fixed");
  expect(picker).toContain("left: 68px");
  expect(picker).toContain("max-height");
});
