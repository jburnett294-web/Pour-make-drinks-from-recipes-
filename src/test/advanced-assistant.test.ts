import { describe, expect, it, vi } from "vitest";

import {
  answerFromDraft,
  askAdvancedAssistant,
  type GeminiGenerateFn,
} from "@/server/advanced-assistant";

describe("advanced assistant (Gemini AI)", () => {
  it("turns a bar request draft into a valid plan", () => {
    const answer = answerFromDraft({
      request: "gin, lime juice and simple syrup",
      name: "Gimlet",
      message: "A sharp little drink.",
      note: "Serve it very cold.",
    });

    expect(answer.kind).toBe("drink");
    if (answer.kind !== "drink") throw new Error("expected a drink");
    expect(answer.plan.name).toBe("Gimlet");
    expect(answer.plan.pours.map((pour) => pour.label)).toContain("Gin");
    expect(answer.plan.pours.every((pour) => pour.known || pour.category === "ice")).toBe(true);
    expect(answer.plan.steps.length).toBeGreaterThan(0);
    expect(answer.message).toBe("A sharp little drink.");
  });

  it("asks a short question when a legacy bar request cannot match", () => {
    const answer = answerFromDraft({ request: "gin and moon dust" });
    expect(answer.kind).toBe("question");
  });

  it("passes a model question through", () => {
    const answer = answerFromDraft({ question: "Do you have lime or lemon?" });
    expect(answer).toEqual({ kind: "question", message: "Do you have lime or lemon?" });
  });

  it("calls Gemini with gemini-4-hydrogen, structured schema, and system prompt", async () => {
    const generateContent = vi.fn<GeminiGenerateFn>(async () => ({
      text: JSON.stringify({
        kind: "drink",
        name: "Gin Lime",
        glass: "Cocktail glass",
        method: "shake",
        message: "Try this crisp gimlet.",
        note: "Serve ice cold.",
        pours: [
          { label: "Gin", category: "liquors", amount: 2, color: "#C5E6D0" },
          { label: "Lime juice", category: "juices", amount: 1, color: "#B7D97A" },
        ],
        steps: ["Add gin and lime juice to a shaker with ice.", "Shake well and strain into a cocktail glass."],
      }),
    }));

    const result = await askAdvancedAssistant("I have gin and lime", {
      apiKey: "test-gemini-key",
      generateContent,
      context: { mode: "cocktail" },
    });

    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected an answer");
    expect(result.answer.kind).toBe("drink");
    expect(generateContent).toHaveBeenCalledTimes(1);
    const callArgs = generateContent.mock.calls[0]![0];
    expect(callArgs.model).toBe("gemini-4-hydrogen");
    expect(callArgs.systemInstruction).toContain("BAR:");
    expect(callArgs.systemInstruction).toContain("Glass jug (196 oz)");
    expect(callArgs.contents[callArgs.contents.length - 1]?.parts[0]?.text).toBe("I have gin and lime");
  });

  it("returns not_configured when GEMINI_API_KEY is missing", async () => {
    const result = await askAdvancedAssistant("gin and lime", { apiKey: "" });
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("expected a failure");
    expect(result.code).toBe("not_configured");
    expect(result.status).toBe(503);
  });

  it("reports busy cleanly when Gemini returns rate limit 429", async () => {
    const generateContent = vi.fn<GeminiGenerateFn>(async () => {
      const err = new Error("Resource exhausted 429");
      Object.assign(err, { status: 429 });
      throw err;
    });
    const result = await askAdvancedAssistant("gin and lime", {
      apiKey: "test-gemini-key",
      generateContent,
    });
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("expected a failure");
    expect(result.code).toBe("busy");
    expect(result.status).toBe(429);
  });

  it("crafts any custom drink with non-catalog ingredients like oat milk and brown sugar syrup", () => {
    const answer = answerFromDraft({
      kind: "drink",
      name: "Brown Sugar Oat Espresso",
      glass: "Highball glass",
      method: "shake",
      message: "Velvety iced espresso shaken with warm brown sugar and oat milk.",
      note: "Shake hard with ice for silky foam.",
      tastingNotes: ["Roasted espresso", "Caramel sweetness", "Creamy oat"],
      character: { healthy: false, sweet: true, boozy: false },
      followUps: ["Make it warm in a mug", "Less sweet"],
      pours: [
        { label: "Espresso", category: "other", amount: 2, color: "#513629" },
        { label: "Brown sugar syrup", category: "syrups", amount: 1, color: "#7A4624" },
        { label: "Oat milk", category: "other", amount: 7, color: "#EFE6D2" },
        { label: "Cinnamon", category: "seasonings", amount: 1, color: "#A45C38" },
      ],
      steps: [
        "Shake espresso and brown sugar syrup with ice for 10 seconds.",
        "Strain over fresh ice into a highball glass.",
        "Top with oat milk and a pinch of cinnamon.",
      ],
    });

    expect(answer.kind).toBe("drink");
    if (answer.kind !== "drink") throw new Error("expected a drink");
    expect(answer.plan.glass).toBe("Highball glass");
    expect(answer.plan.totalOz).toBe(10);
    expect(answer.tastingNotes).toEqual(["Roasted espresso", "Caramel sweetness", "Creamy oat"]);
    expect(answer.followUps).toEqual(["Make it warm in a mug", "Less sweet"]);
    expect(answer.character).toEqual({ healthy: false, sweet: true, boozy: false });

    const espresso = answer.plan.pours.find((p) => p.label === "Espresso");
    const oatMilk = answer.plan.pours.find((p) => p.label === "Oat milk");
    expect(espresso?.known).toBe(true);
    expect(oatMilk).toMatchObject({
      label: "Oat milk",
      category: "other",
      color: "#EFE6D2",
      amount: 7,
      known: false,
    });
  });

  it("understands big jug cup size and scales dominant apple with light pineapple to 196 oz", () => {
    const answer = answerFromDraft({
      kind: "drink",
      name: "Apple Pineapple Party Jug",
      glass: "Glass jug",
      method: "stir",
      message: "A crisp apple-dominant juice batch with a bright hint of pineapple.",
      note: "Chill the jug before serving over ice.",
      pours: [
        { label: "Apple juice", category: "juices", amount: 5, color: "#CFE27D" },
        { label: "Pineapple juice", category: "juices", amount: 1, color: "#F4D35E" },
      ],
      steps: [
        "Pour apple juice and pineapple juice into a glass jug.",
        "Stir gently to combine and chill.",
      ],
    });

    expect(answer.kind).toBe("drink");
    if (answer.kind !== "drink") throw new Error("expected a drink");
    expect(answer.plan.glass).toBe("Glass jug");
    expect(answer.plan.totalOz).toBe(196);
    const apple = answer.plan.pours.find((p) => p.id === "apple-juice")!;
    const pineapple = answer.plan.pours.find((p) => p.id === "pineapple-juice")!;
    expect(apple.amount).toBeGreaterThan(150);
    expect(pineapple.amount).toBeLessThan(40);
    expect(apple.amount + pineapple.amount).toBe(196);
  });

  it("strips alcohol in zero-proof mode and scales down to smaller cup preferences", () => {
    const answer = answerFromDraft(
      {
        kind: "drink",
        name: "Sparkling Lime",
        glass: "Highball glass",
        method: "shake",
        pours: [
          { label: "Gin", category: "liquors", amount: 2, color: "#C5E6D0" },
          { label: "Lime juice", category: "juices", amount: 2, color: "#B7D97A" },
          { label: "Club soda", category: "mixers", amount: 6, color: "#BCE5EF" },
        ],
      },
      { mode: "zero-proof", preferredGlass: "Cocktail glass" },
    );

    expect(answer.kind).toBe("drink");
    if (answer.kind !== "drink") throw new Error("expected a drink");
    expect(answer.plan.glass).toBe("Cocktail glass");
    expect(answer.plan.totalOz).toBeLessThanOrEqual(3.5);
    expect(answer.plan.pours.some((p) => p.category === "liquors")).toBe(false);
    expect(answer.character?.boozy).toBe(false);
  });
});
