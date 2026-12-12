import { CUSTOM_INGREDIENTS } from "@/lib/drink-catalogue";
import { planDrink, type PlannedDrink } from "@/lib/drink-builder";
import { listOf } from "@/lib/drink-rules";
import type { MixologyAnswer } from "@/lib/mixology-assistant";

/**
 * The online assistant. This file runs only on the server. It calls Lovable's AI
 * gateway, so LOVABLE_API_KEY never reaches the browser or the APK.
 */

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
// Set ADVANCED_AI_MODEL to another gateway model without a code change.
const DEFAULT_MODEL = "openai/gpt-5.5";
const GATEWAY_TIMEOUT_MS = 18000;
const MAX_MESSAGE = 500;

const BAR = CUSTOM_INGREDIENTS.map((item) => `${item.label} (${item.category})`).join(", ");
const NON_DRINK = new Set(["ice", "garnishes", "bitters", "seasonings"]);

export type AdvancedDraft = {
  request?: string;
  name?: string;
  message?: string;
  note?: string;
  question?: string;
};

export type AdvancedResult =
  | { ok: true; answer: MixologyAnswer }
  | {
      ok: false;
      status: number;
      code: "not_configured" | "busy" | "failed";
      message: string;
    };

const clip = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const askOne = (message: string): MixologyAnswer => ({ kind: "question", message });

/** The prompt gives the model the same bar list that the app can pour. */
export function advancedSystemPrompt(): string {
  return [
    "You are Pour's Advanced Mixology Assistant. The app has a fixed bar. Turn a user's words into one drink the app can pour.",
    "Use only ingredients whose labels are in the BAR list. Short common names may stand for a BAR label (lime for lime juice), but never invent an ingredient.",
    "If the request names a classic cocktail, use its usual ingredients and its name.",
    "Respect requests for no alcohol, and avoid ingredients the user says they cannot have.",
    `Choose 2 to 5 ingredients. At least one must be a drink ingredient, not ice, a garnish, a bitter or a seasoning. The app sets amounts, glass and mixing method, so do not give amounts.`,
    "If the request has no usable bar ingredient, or you must ask one question first, ask one short question.",
    "Return one JSON object only, with no markdown and no words around it.",
    'For a drink: {"request":"comma-separated BAR ingredient names","name":"short drink name","message":"one or two friendly sentences","note":"one short serving tip"}',
    'For a question: {"question":"one short question"}',
    `BAR: ${BAR}`,
  ].join("\n");
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function readContent(payload: unknown): string {
  const root = asRecord(payload);
  if (!root) return "";
  if (typeof root["output_text"] === "string") return root["output_text"];
  const choices = root["choices"];
  if (!Array.isArray(choices) || !choices.length) return "";
  const message = asRecord(asRecord(choices[0])?.["message"]);
  const content = message?.["content"];
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        const item = asRecord(part);
        return typeof item?.["text"] === "string" ? item["text"] : "";
      })
      .join("");
  }
  return "";
}

export function readAdvancedDraft(content: string): AdvancedDraft | null {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const parsed: unknown = JSON.parse(content.slice(start, end + 1));
    const draft = asRecord(parsed);
    if (!draft) return null;
    const text = (key: "request" | "name" | "message" | "note" | "question") =>
      typeof draft[key] === "string" ? (draft[key] as string).trim() : "";
    const next: AdvancedDraft = {
      request: text("request"),
      name: text("name"),
      message: text("message"),
      note: text("note"),
      question: text("question"),
    };
    return next.request || next.question ? next : null;
  } catch {
    return null;
  }
}

/**
 * Turns the model's short ingredient request into the same plan the app builds
 * by hand. The local planner keeps the glass sizes, amounts and steps valid.
 */
export function answerFromDraft(draft: AdvancedDraft): MixologyAnswer {
  const question = clip(draft.question, 240);
  if (question) return askOne(question);

  const request = clip(draft.request, 300);
  const plan = request ? planDrink(request, CUSTOM_INGREDIENTS) : null;
  if (!plan) return askOne("I could not find a bar ingredient in that. Tell me what you have, like gin, lime or soda.");

  const drinkPours = plan.pours.filter((pour) => !NON_DRINK.has(pour.category));
  if (!drinkPours.length) {
    return askOne("I need a drink ingredient, not only ice or a garnish. Try gin, lime or juice.");
  }

  const unknown = plan.pours.filter((pour) => pour.category !== "ice" && !pour.known);
  if (unknown.length) {
    return askOne(
      `I could not match ${listOf(unknown.map((pour) => pour.label))} to the bar. Tell me what you have, like gin, lime or soda.`,
    );
  }

  const namedPlan: PlannedDrink = { ...plan, name: clip(draft.name, 48) || plan.name };
  const labels = drinkPours.map((pour) => pour.label);
  const shown = labels.length > 3 ? `${labels.slice(0, 3).join(", ")} and more` : listOf(labels);
  const method = namedPlan.method === "shake" ? "Shake" : "Stir";
  const fallback = `I built a ${namedPlan.name} from ${shown}. ${method} it, then pour it into a ${namedPlan.glass.toLowerCase()}.`;

  return {
    kind: "drink",
    message: clip(draft.message, 400) || fallback,
    note: clip(draft.note, 200) || "Taste it before serving. Add a little sweet or sour if it needs it.",
    plan: namedPlan,
  };
}

/**
 * Calls the Lovable AI gateway. Every failure is a short, safe message so the
 * screen can offer Offline instead of showing a broken assistant.
 */
export async function askAdvancedAssistant(
  message: string,
  options: {
    apiKey?: string;
    model?: string;
    gatewayFetch?: typeof fetch;
    /** Ask the model for pure JSON. The Groq worker turns this on. */
    jsonMode?: boolean;
  } = {},
): Promise<AdvancedResult> {
  const text = message.trim().slice(0, MAX_MESSAGE);
  if (!text) return { ok: false, status: 400, code: "failed", message: "Tell me what you have first." };

  const key = options.apiKey ?? process.env["LOVABLE_API_KEY"];
  if (!key) {
    return {
      ok: false,
      status: 503,
      code: "not_configured",
      message: "Advanced is not available yet. Use Offline until it is set up.",
    };
  }

  const model = options.model ?? process.env["ADVANCED_AI_MODEL"] ?? DEFAULT_MODEL;
  const call = options.gatewayFetch ?? fetch;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GATEWAY_TIMEOUT_MS);

  try {
    const response = await call(GATEWAY_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: advancedSystemPrompt() },
          { role: "user", content: `User request: ${JSON.stringify(text)}` },
        ],
        temperature: 0.35,
        // gpt-oss spends tokens on reasoning, so keep room for the JSON after it.
        max_tokens: 2000,
        ...(options.jsonMode ? { response_format: { type: "json_object" } } : {}),
      }),
      signal: controller.signal,
    });

    if (response.status === 429) {
      return {
        ok: false,
        status: 429,
        code: "busy",
        message: "Advanced is busy. Try again in a moment, or use Offline.",
      };
    }
    if (!response.ok) {
      const notConfigured = response.status === 401 || response.status === 403;
      return {
        ok: false,
        status: notConfigured ? 503 : 502,
        code: notConfigured ? "not_configured" : "failed",
        message: notConfigured
          ? "Advanced is not available yet. Use Offline until it is set up."
          : "Advanced could not answer. Try again, or use Offline.",
      };
    }

    const payload: unknown = await response.json().catch(() => null);
    const draft = readAdvancedDraft(readContent(payload));
    if (!draft) {
      return {
        ok: false,
        status: 502,
        code: "failed",
        message: "Advanced sent an answer I could not read. Use Offline.",
      };
    }
    return { ok: true, answer: answerFromDraft(draft) };
  } catch {
    return {
      ok: false,
      status: 504,
      code: "failed",
      message: "Advanced needs the internet. Check your connection, or use Offline.",
    };
  } finally {
    clearTimeout(timeout);
  }
}
