import { describe, expect, it } from "vitest";

import { suggestFor } from "@/lib/spellcheck";

const LABELS = [
  "Orange liqueur",
  "Orange juice",
  "Orange bitters",
  "Lime juice",
  "Tequila",
  "Coffee liqueur",
  "Bénédictine",
  "White grapefruit juice",
  "Crème de cassis",
];

const first = (text: string, caret = text.length) => suggestFor(text, caret, LABELS, 1)[0];

describe("ingredient spell helper", () => {
  it("finishes the ingredient name as it is typed", () => {
    const pick = first("orange li")!;
    expect(pick.text).toBe("orange liqueur");
    expect(pick.start).toBe(0);
    expect(pick.end).toBe(9);
  });

  it("prefers the whole ingredient over one of its words", () => {
    expect(first("orange ju")!.text).toBe("orange juice");
    expect(first("orange b")!.text).toBe("orange bitters");
  });

  it("suggests a single ingredient word", () => {
    const pick = first("tequila and li")!;
    expect(pick.text).toBe("lime");
    expect(pick.start).toBe(12);
    expect(pick.end).toBe(14);
  });

  it("fixes a misspelt ingredient after the word is finished", () => {
    expect(first("orange liquers")!.text).toBe("orange liqueur");
    expect(first("coffee liquer")!.text).toBe("coffee liqueur");
  });

  it("reads through accents", () => {
    expect(first("benedictin")!.text).toBe("benedictine");
  });

  it("offers nothing for a correct word", () => {
    expect(first("tequila")).toBeUndefined();
    expect(first("orange liqueur")).toBeUndefined();
    expect(first("tequila and lime juice")).toBeUndefined();
  });

  it("does not guess from one letter or a common word", () => {
    expect(first("t")).toBeUndefined();
    expect(first("what can i")).toBeUndefined();
  });

  it("keeps the capital the reader typed", () => {
    expect(first("Orange li")!.text).toBe("Orange liqueur");
  });
});
