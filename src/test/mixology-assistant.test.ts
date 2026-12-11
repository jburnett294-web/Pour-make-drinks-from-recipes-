import { expect, it } from "vitest";

import { CUSTOM_INGREDIENTS } from "@/lib/drink-catalogue";
import { askMixology, type MixologyAnswer } from "@/lib/mixology-assistant";

const drink = (text: string) => {
  const answer: MixologyAnswer = askMixology(text, CUSTOM_INGREDIENTS);
  expect(answer.kind).toBe("drink");
  if (answer.kind !== "drink") throw new Error("expected a drink");
  return answer;
};

const labels = (answer: ReturnType<typeof drink>) =>
  answer.plan.pours.map((pour) => pour.label);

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
