import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const css = readFileSync("src/styles.css", "utf8").replace(/\r\n/g, "\n");

it("gives every box in the playground column the same border", () => {
  const rule = css.match(/\.custom-controls \.custom-name,[\s\S]*?\{[^}]*\}/);
  expect(rule, "the shared border rule").toBeTruthy();
  const body = rule![0];
  for (const target of [".custom-name", ".custom-ingredient-group", ".custom-splash", ".custom-actions .chip"]) {
    expect(body, target).toContain(`.custom-controls ${target}`);
  }
  // One width, one colour, for all of them.
  expect(body.match(/border: 1px solid var\(--border\);/g)).toHaveLength(1);
});

it("keeps the glass panel on that same 1px edge", () => {
  expect(css).toMatch(/\.custom-visual \{[^}]*border: 1px solid var\(--border\);/);
  // Nothing in the column overrides the shared edge with a heavier one.
  const overrides = css.match(/\.custom-controls[^{]*\{[^}]*border-width: (?!1px)[^}]*\}/g) ?? [];
  expect(overrides).toEqual([]);
});

it("scrolls the ingredient lists inside their own column", () => {
  const rule = css.match(/\n  \.custom-splashes \{ --custom-row[^}]*\}/)?.[0] ?? "";
  expect(rule).toContain("overflow-y: auto");
  // Five groups tall, so the sixth peeks in and shows the list scrolls.
  expect(rule).toContain("--custom-row: 46px");
  expect(rule).toContain("max-height: calc(5 * var(--custom-row)");
  // Its width comes from the shared rule that also draws the description box.
  const shared = css.match(/\n  \.custom-description-box,\n  \.custom-splashes \{[^}]*\}/)?.[0] ?? "";
  expect(shared).toContain("width: 100%");
  expect(shared).toContain("box-sizing: border-box");
});

it("keeps the description field a fixed size", () => {
  const field = css.match(/\n  \.custom-description \{[^}]*\}/)?.[0] ?? "";
  expect(field).toContain("height: 84px");
  expect(field).toContain("max-height: 84px");
  expect(field).toContain("resize: none");
});

it("draws the description box and the ingredient list with one rule", () => {
  const shared = css.match(/\n  \.custom-description-box,\n  \.custom-splashes \{[^}]*\}/)?.[0] ?? "";
  expect(shared).toContain("width: 100%");
  expect(shared).toContain("max-width: 100%");
  expect(shared).toContain("box-sizing: border-box");
  // Both take their width from the shared rule; the field and the list draw the same box.
  const field = css.match(/\n  \.custom-description \{[^}]*\}/)?.[0] ?? "";
  expect(field).toContain("border: 1px solid var(--border)");
  expect(field).toContain("border-radius: 12px");
  expect(css).toMatch(/\n  \.custom-splashes \{ border: 0; border-radius: 0; background: transparent; \}/);
});

it("keeps the list the full width of the column while it scrolls", () => {
  const shared = css.match(/\n  \.custom-description-box,\n  \.custom-splashes \{[^}]*\}/)?.[0] ?? "";
  expect(shared).toContain("width: 100%");
  expect(shared).toContain("max-width: 100%");
  expect(shared).toContain("box-sizing: border-box");
  // The bar is thin and laid over the edge, so it cannot take width from the rows.
  expect(css).toMatch(/\*::-webkit-scrollbar \{ width: 8px; height: 8px; \}/);
  const listRule = css.match(/\n  \.custom-splashes \{ --custom-row[^}]*\}/)?.[0] ?? "";
  expect(listRule).toContain("scrollbar-width: thin");
});

it("measures the description box and the name field like the ingredient lists", () => {
  // Border included in the width, so they end exactly where the groups end.
  const shared = css.match(/\n  \.custom-description-box,\n  \.custom-splashes \{[^}]*\}/)?.[0] ?? "";
  const nameField = css.match(/\n  \.custom-name \{[^}]*\}/)?.[0] ?? "";
  // The description box takes its width from the rule it shares with the list.
  for (const [label, rule] of [["description box", shared], ["name field", nameField]] as const) {
    expect(rule, label).toContain("box-sizing: border-box");
    expect(rule, label).toContain("width: 100%");
    expect(rule, label).toContain("max-width: 100%");
  }
  const lists = css.match(/\n  \.custom-description-box,\n  \.custom-splashes \{[^}]*\}/)?.[0] ?? "";
  expect(lists).toContain("box-sizing: border-box");
});

it("lines the column's rows up with the boxed panel above them", () => {
  // The panel's 20px padding is inside its edge, so the column carries the same 20px.
  expect(css).toMatch(/\n  \.custom-controls \{ padding: 0 20px; \}/);
  expect(css).toMatch(/\.custom-visual \{[^}]*padding: 20px;/);
});

it("makes every row in the column exactly the column's width", () => {
  // A block column, so a row can never be given a wider area than the column.
  expect(css).toMatch(/\.custom-controls \{ display: block;[^}]*max-width: 100%; \}/);
  expect(css).toMatch(/\.custom-controls > \* \{[^}]*width: 100%; max-width: 100%; box-sizing: border-box; \}/);
  // And the list cannot be pushed wider than that by a scrollbar.
  expect(css).toMatch(/\.custom-splashes \{[^}]*overflow-x: hidden/);
});

it("sets the description's title above its box, like Name your drink", () => {
  const label = css.match(/\.custom-controls > \.custom-description-box > \.custom-name-label \{[^}]*\}/)?.[0] ?? "";
  // In the flow, above the field: no overlay, no clipped text.
  expect(label).toContain("display: block");
  expect(label).not.toContain("position: absolute");
  expect(label).not.toContain("translateY");
  // The box holds the title and the field; the field keeps the border and the fixed height.
  const field = css.match(/\n  \.custom-description \{[^}]*\}/)?.[0] ?? "";
  expect(field).toContain("height: 84px");
  expect(field).toContain("border: 1px solid var(--border)");
  expect(field).toContain("resize: none");
});

it("draws no line around the description's holder", () => {
  // The wrapper only groups the title and the field; the field itself is the only box.
  expect(css).not.toMatch(/\.custom-controls \.custom-description-box,/);
  expect(css).toMatch(/\.custom-description-box,\n  \.custom-splashes \{[^}]*border: 0;/);
  expect(css).toMatch(/\n  \.custom-description \{[^}]*border: 1px solid var\(--border\);/);
});

it("leaves the ingredient list see-through, so the page shows behind the groups", () => {
  expect(css).toMatch(/\n  \.custom-splashes \{ border: 0; border-radius: 0; background: transparent; \}/);
  // Each group keeps its own lighter fill, which is what makes the transparency visible.
  expect(css).toMatch(/\.custom-ingredient-group \{[^}]*background: color-mix\(in srgb, var\(--card\) 76%, transparent\)/);
});

it("starts the ingredient list at the same left edge as the description box", () => {
  const rule = css.match(/\n  \.custom-splashes \{ --custom-row[^}]*\}/)?.[0] ?? "";
  // No left padding: the groups line up with the field above them. The right strip is for the bar.
  expect(rule).toContain("padding: var(--custom-pad-t, 0) var(--custom-pad-r, 10px) var(--custom-pad-b, 0) var(--custom-pad-l, 0)");
  // And no frame around the list any more.
  expect(css).not.toMatch(/\n  \.custom-splashes \{[^}]*border: 1px solid/);
});

it("shows no scrollbar in the description field", () => {
  const field = css.match(/\n  \.custom-description \{[^}]*\}/)?.[0] ?? "";
  expect(field).toContain("overflow-y: hidden");
  expect(field).toContain("scrollbar-width: none");
  expect(css).toMatch(/\.custom-description::-webkit-scrollbar \{ width: 0; height: 0; \}/);
});
