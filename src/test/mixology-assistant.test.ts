import { expect, it } from "vitest";

import { CUSTOM_INGREDIENTS } from "@/lib/drink-catalogue";
import { planDrink } from "@/lib/drink-builder";
import { askMixology, type MixologyAnswer } from "@/lib/mixology-assistant";
import { LEARNED_CLASSICS, LEARNED_MOODS } from "@/lib/offline-classics";

const drink = (text: string) => {
  const answer: MixologyAnswer = askMixology(text, CUSTOM_INGREDIENTS);
  expect(answer.kind).toBe("drink");
  if (answer.kind !== "drink") throw new Error("expected a drink");
  return answer;
};

const labels = (answer: ReturnType<typeof drink>) => answer.plan.pours.map((pour) => pour.label);

it("asks for an ingredient when the message is empty", () => {
  const answer = askMixology("", CUSTOM_INGREDIENTS);
  expect(answer.kind).toBe("question");
  expect(answer.message).toContain("Tell me what you have");
});

it("turns three ingredients into a drink with steps", () => {
  const answer = drink("gin, lime and soda");
  expect(labels(answer)).toContain("Gin");
  expect(labels(answer)).toContain("Lime juice");
  expect(labels(answer)).toContain("Club soda");
  expect(answer.plan.steps.length).toBeGreaterThan(0);
  expect(answer.message).toContain("Gin");
  expect(answer.note.length).toBeGreaterThan(0);
});

it("knows a classic drink by name", () => {
  const answer = drink("make me a margarita");
  expect(answer.plan.name).toBe("Margarita");
  expect(labels(answer)).toContain("Tequila");
  expect(labels(answer)).toContain("Triple sec");
});

it("leaves alcohol out when asked", () => {
  const answer = drink("no alcohol");
  const categories = answer.plan.pours.map((pour) => pour.category);
  expect(categories).not.toContain("liquors");
  expect(categories).not.toContain("liqueurs");
  expect(categories).not.toContain("wines");
  expect(answer.note).toContain("No alcohol");
});

it("adds a sweet touch when asked", () => {
  const answer = drink("something sweet");
  expect(labels(answer)).toContain("Simple syrup");
});

it("keeps sweet when it is part of sweet vermouth", () => {
  const answer = drink("sweet vermouth and gin");
  expect(labels(answer)).toContain("Sweet vermouth");
  expect(labels(answer)).toContain("Gin");
  // "Sweet" names the vermouth here, so it is not a second request for syrup.
  expect(labels(answer)).not.toContain("Simple syrup");
  expect(labels(answer)).not.toContain("Lime juice");
});

it("keeps sour when it is part of sour mix", () => {
  const answer = drink("gin and sour mix");
  expect(labels(answer)).toContain("Sour mix");
  expect(labels(answer)).toContain("Gin");
  // "Sour" names the mixer here, so it is not a second request for lime juice.
  expect(labels(answer)).not.toContain("Lime juice");
  expect(answer.note).not.toContain("bubbles");
});

it("filters a bar label with parentheses when asked for no alcohol", () => {
  const answer = drink("no alcohol crème de cacao (dark)");
  expect(labels(answer)).not.toContain("Crème de cacao (dark)");
  expect(labels(answer)).not.toContain("Cacao");
  expect(labels(answer)).not.toContain("Dark");
  expect(labels(answer)).toContain("Club soda");
});

it("picks a drink for a surprise", () => {
  const answer = drink("surprise me");
  expect(answer.plan.pours.length).toBeGreaterThan(0);
  expect(answer.message).toContain("Here is a good place to start");
});

it("asks again when no ingredient is named", () => {
  const answer = askMixology("hello there", CUSTOM_INGREDIENTS);
  expect(answer.kind).toBe("question");
  expect(answer.message).toContain("could not find an ingredient");
});

it("keeps every learned recipe pour-able from the bar", () => {
  const nonDrink = new Set(["ice", "garnishes", "bitters", "seasonings"]);
  for (const entry of [...LEARNED_CLASSICS, ...LEARNED_MOODS]) {
    const plan = planDrink(entry.request, CUSTOM_INGREDIENTS);
    expect(plan, entry.name).not.toBeNull();
    if (!plan) continue;
    expect(
      plan.pours.every((pour) => pour.known),
      entry.name,
    ).toBe(true);
    expect(
      plan.pours.some((pour) => !nonDrink.has(pour.category)),
      entry.name,
    ).toBe(true);
  }
});

it("knows a classic it learned from the advanced helper", () => {
  const answer = drink("make me a pisco sour");
  expect(answer.plan.name).toBe("Pisco sour");
  expect(labels(answer)).toContain("Pisco");
  expect(answer.note).toContain("egg white");
});

it("turns a mood into a starter drink it learned from the advanced helper", () => {
  const answer = drink("something bitter");
  expect(answer.plan.name).toBe("Negroni");
  expect(labels(answer)).toContain("Campari");
  expect(answer.message).toContain("Here is a good place to start");
  expect(answer.note).toContain("orange peel");
});

it("keeps the named ingredient when a mood word comes with it", () => {
  const answer = drink("bitter gin");
  expect(labels(answer)).toContain("Gin");
  expect(labels(answer)).not.toContain("Campari");
  expect(labels(answer)).not.toContain("Bitter");
});

it("does not pour a mood word as an ingredient", () => {
  const answer = drink("coffee and gin");
  expect(labels(answer)).toContain("Gin");
  expect(labels(answer)).not.toContain("Coffee");
});

it("leaves out an ingredient the guest cannot have", () => {
  const answer = drink("gin without lime");
  expect(labels(answer)).toContain("Gin");
  expect(labels(answer)).not.toContain("Lime juice");
});

it("asks for another ingredient when every named one is left out", () => {
  const answer = askMixology("no gin please", CUSTOM_INGREDIENTS);
  expect(answer.kind).toBe("question");
  expect(answer.message).toContain("Gin");
  expect(answer.message).toContain("another ingredient");
});

it("pours a Cuba libre with white rum", () => {
  const answer = drink("cuba libre");
  expect(labels(answer)).toContain("White rum");
  expect(labels(answer)).not.toContain("Dark rum");
});

it("reads the longest classic name first", () => {
  const answer = drink("espresso martini");
  expect(answer.plan.name).toBe("Espresso martini");
  expect(labels(answer)).toContain("Kahlúa");
});

it("reads a classic name with an accent", () => {
  const answer = drink("piña colada");
  expect(answer.plan.name).toBe("Piña colada");
});
