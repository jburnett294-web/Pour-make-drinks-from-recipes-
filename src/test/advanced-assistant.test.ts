import { describe, expect, it, vi } from "vitest";

import { answerFromDraft, askAdvancedAssistant } from "@/server/advanced-assistant";

describe("advanced assistant", () => {
  it("turns the model's bar request into a valid plan", () => {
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

  it("asks a short question when the bar cannot match the request", () => {
    const answer = answerFromDraft({ request: "gin and moon dust" });
    expect(answer.kind).toBe("question");
  });

  it("passes a model question through", () => {
    const answer = answerFromDraft({ question: "Do you have lime or lemon?" });
    expect(answer).toEqual({ kind: "question", message: "Do you have lime or lemon?" });
  });

  it("calls the Lovable gateway with the server key and chosen model", async () => {
    const gatewayFetch = vi.fn(async (..._args: Parameters<typeof fetch>) => ({
      ok: true,
      status: 200,
      json: async () => ({
        choices: [
          {
            message: {
              content:
                '```json\n{"request":"gin, lime juice","name":"Gin Lime","message":"Try this.","note":"Cold."}\n```',
            },
          },
        ],
      }),
    }));

    const result = await askAdvancedAssistant("I have gin and lime", {
      apiKey: "test-key",
      model: "test/model",
      gatewayFetch: gatewayFetch as unknown as typeof fetch,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected an answer");
    expect(result.answer.kind).toBe("drink");
    expect(gatewayFetch).toHaveBeenCalledTimes(1);
    const [url, init] = gatewayFetch.mock.calls[0]!;
    expect(url).toBe("https://ai.gateway.lovable.dev/v1/chat/completions");
    const headers = init?.headers as Record<string, string>;
    expect(headers["Authorization"]).toBe("Bearer test-key");
    const body = JSON.parse(String(init?.body)) as {
      model: string;
      messages: Array<{ role: string; content: string }>;
    };
    expect(body.model).toBe("test/model");
    expect(body.messages[0]?.role).toBe("system");
    expect(body.messages[0]?.content).toContain("BAR:");
    expect(body.messages[1]?.content).toContain("gin");
  });

  it("does not call the gateway when the server has no key", async () => {
    const gatewayFetch = vi.fn(async (..._args: Parameters<typeof fetch>) => ({
      ok: false,
      status: 500,
    }));
    const result = await askAdvancedAssistant("gin and lime", {
      apiKey: "",
      gatewayFetch: gatewayFetch as unknown as typeof fetch,
    });
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("expected a failure");
    expect(result.code).toBe("not_configured");
    expect(gatewayFetch).not.toHaveBeenCalled();
  });

  it("reports a busy gateway without reading a body", async () => {
    const gatewayFetch = vi.fn(async (..._args: Parameters<typeof fetch>) => ({ ok: false, status: 429 }));
    const result = await askAdvancedAssistant("gin and lime", {
      apiKey: "test-key",
      gatewayFetch: gatewayFetch as unknown as typeof fetch,
    });
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("expected a failure");
    expect(result.code).toBe("busy");
    expect(result.status).toBe(429);
  });
});
