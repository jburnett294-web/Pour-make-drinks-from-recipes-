import { describe, expect, it, vi } from "vitest";
import { askGroqAssistant, DEFAULT_GROQ_MODEL } from "@/server/groq-assistant";

const drinkDraft = {
  kind: "drink",
  message: "A bright, simple lime soda.",
  name: "Lime Fizz",
  glass: "Highball glass",
  method: "stir",
  pours: [
    { label: "Lime juice", category: "juices", amount: 1.5, color: "#B7D97A" },
    { label: "Club soda", category: "mixers", amount: 6, color: "#BCE5EF" },
    { label: "Simple syrup", category: "syrups", amount: 0.5, color: "#E9D7A5" },
  ],
  steps: ["Fill the glass with ice.", "Pour in the lime and syrup.", "Top with soda and stir."],
  note: "Serve cold.",
  tastingNotes: ["Crisp", "Bright"],
  character: { healthy: true, sweet: false, boozy: false },
  followUps: ["Less sweet", "More lime", "Add mint"],
};

const reply = (content: unknown) =>
  vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => ({
    ok: true,
    status: 200,
    json: async () => ({ choices: [{ message: { content: JSON.stringify(content) } }] }),
  } as unknown as Response));

describe("askGroqAssistant", () => {
  it("uses strict JSON schema output and returns a complete drink answer", async () => {
    const fetchImpl = reply(drinkDraft);
    const result = await askGroqAssistant("A simple lime soda, please.", {
      apiKey: "test-key",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    expect(result.ok).toBe(true);
    if (!result.ok || result.answer.kind !== "drink") throw new Error("expected a drink answer");
    expect(result.answer.plan.name).toBe("Lime Fizz");
    expect(result.answer.plan.pours.length).toBeGreaterThanOrEqual(3);
    expect(result.answer.tastingNotes).toEqual(["Crisp", "Bright"]);
    expect(result.answer.followUps).toEqual(["Less sweet", "More lime", "Add mint"]);

    const init = fetchImpl.mock.calls[0]?.[1] as RequestInit;
    const body = JSON.parse(String(init.body));
    expect(body.model).toBe(DEFAULT_GROQ_MODEL);
    expect(body.response_format.type).toBe("json_schema");
    expect(body.response_format.json_schema.strict).toBe(true);
    expect(body.response_format.json_schema.schema.required).toContain("followUps");
    expect(body.response_format.json_schema.schema.properties.glass.anyOf[0].enum).toContain("Highball glass");
    expect(body.messages[0].content).toContain("BAR:");
    expect(body.messages[0].content).toContain("JSON");
  });

  it("returns a Gemini-style clarifying question with suggestions", async () => {
    const fetchImpl = reply({
      kind: "question",
      message: "What sounds good?",
      question: "What kind of drink are you in the mood for?",
      suggestions: ["Something citrusy", "A zero-proof drink", "A warm cafe drink"],
    });
    const result = await askGroqAssistant("hi", {
      apiKey: "test-key",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    expect(result.ok).toBe(true);
    if (!result.ok || result.answer.kind !== "question") throw new Error("expected a question answer");
    expect(result.answer.message).toContain("mood");
    expect(result.answer.suggestions).toEqual(["Something citrusy", "A zero-proof drink", "A warm cafe drink"]);
  });

  it("asks for the server key when it is missing", async () => {
    const result = await askGroqAssistant("A simple lime soda, please.");
    expect(result).toMatchObject({ ok: false, status: 503, code: "not_configured" });
  });
});
