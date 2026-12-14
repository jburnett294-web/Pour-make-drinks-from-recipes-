import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { PourApp } from "@/components/pour/PourApp";
import { stepsInGlass } from "@/lib/drink-rules";
import { glassById } from "@/lib/glasses";

const openDrink = () => {
  render(<PourApp drinkId="creamcaramel" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
};

const pill = () => document.querySelector(".glass-stepper")?.textContent ?? "";
const meta = () => document.querySelector(".panel .meta")?.textContent ?? "";
// The shape is drawn from the glass's own bowl, so its clip changes with the glass.
const bowl = () =>
  document.querySelector<HTMLElement>(".stage .glass-wrap")?.style.getPropertyValue("--glass-clip") ?? "";
const steps = () =>
  Array.from(document.querySelectorAll(".panel ul")[0]?.querySelectorAll(".st") ?? []).map(
    (node) => node.textContent ?? "",
  );

it("changes the glass and its steps together, and back again", () => {
  openDrink();

  // The drink opens in its own glass, and its first step names that glass.
  expect(pill()).toBe("Rocks glass");
  expect(meta()).toContain("Rocks glass");
  expect(bowl()).toBe(glassById("rocks").clipCss);
  expect(steps()).toContain("Fill a rocks glass with ice.");

  // Three taps take the rocks drink to a cocktail glass.
  const next = screen.getByRole("button", { name: "Next serving glass" });
  fireEvent.click(next);
  fireEvent.click(next);
  fireEvent.click(next);

  // The name, the drawing and the steps all move to the new glass.
  expect(pill()).toBe("Cocktail glass");
  expect(meta()).toContain("Cocktail glass");
  expect(bowl()).toBe(glassById("cocktail").clipCss);
  expect(steps()).toContain("Chill the cocktail glass with ice.");
  expect(steps().some((step) => step.toLowerCase().includes("rocks"))).toBe(false);

  // One tap back puts the tall glass on the page, with its own steps.
  fireEvent.click(screen.getByRole("button", { name: "Previous serving glass" }));
  expect(pill()).toBe("Tall glass");
  expect(bowl()).toBe(glassById("tall").clipCss);
  expect(steps()).toContain("Fill a tall glass with ice.");
  expect(steps().some((step) => step.toLowerCase().includes("cocktail"))).toBe(false);
});

it("puts the chosen glass in a step that uses the short name", () => {
  // A recipe writes both "a coupe glass" and "a coupe"; both must change.
  expect(stepsInGlass(["Strain into a chilled coupe."], "Coupe glass", "Rocks glass")).toEqual([
    "Strain into a chilled rocks glass.",
  ]);
  expect(stepsInGlass(["Pour into a flute."], "Flute glass", "Mug")).toEqual(["Pour into a mug."]);
  // A stemmed glass is never served over ice, so the ice goes with the old glass.
  expect(stepsInGlass(["Pour it into a tall glass over ice."], "Tall glass", "Coupe glass")).toEqual([
    "Pour it into a coupe glass.",
  ]);
  expect(stepsInGlass(["Pour over ice in a tall glass."], "Tall glass", "Flute glass")).toEqual([
    "Pour into a flute glass.",
  ]);
  expect(stepsInGlass(["Strain over ice in a rocks glass."], "Rocks glass", "Coupe glass")).toEqual([
    "Strain into a coupe glass.",
  ]);
  // "On the rocks" is an idiom, not a glass, so it keeps its words.
  expect(stepsInGlass(["Serve on the rocks."], "Rocks glass", "Coupe glass")).toEqual([
    "Serve on the rocks.",
  ]);
});
