import { GLASSES } from "@/lib/glasses";
import {
  advancedSystemPrompt,
  answerFromDraft,
  readAdvancedDraft,
  type AdvancedContext,
  type AdvancedResult,
} from "./advanced-assistant";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MAX_MESSAGE = 600;
const TIMEOUT_MS = 24_000;

export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";

const nullableString = (description: string) => ({
  anyOf: [{ type: "string", description }, { type: "null" }],
});

const stringArray = (description: string) => ({
  anyOf: [
    { type: "array", description, items: { type: "string" } },
    { type: "null" },
  ],
});

/**
 * The same fields and descriptions as Gemini's DRINK_RESPONSE_SCHEMA.
 * Groq strict mode needs every field present, so fields that do not apply use null.
 */
const GROQ_RESPONSE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    kind: {
      type: "string",
      enum: ["drink", "question"],
      description: "Always return 'drink' unless the input is completely empty or pure gibberish.",
    },
    message: {
      type: "string",
      description: "Friendly 1-2 sentence bartender note describing the drink or answering the user.",
    },
    question: nullableString("Only when kind is 'question': one concise clarifying question."),
    suggestions: stringArray("Only when kind is 'question': 2-3 short example prompts."),
    name: nullableString("Creative, appealing short drink name (under 36 characters)."),
    glass: {
      anyOf: [
        {
          type: "string",
          enum: GLASSES.map((glass) => glass.label),
          description:
            "Must match one of the exact glass names sized to the request (e.g. Jug for big jugs/pitchers/196oz batches, Tall glass for a 16oz everyday drink, Highball glass for 12oz drinks, Rocks glass for 8oz over-ice drinks, Mug for 12oz hot/warm drinks, Coupe glass/Martini glass/Wine glass/Flute glass for 6oz, Cocktail glass for 3.5oz).",
        },
        { type: "null" },
      ],
    },
    method: {
      anyOf: [
        {
          type: "string",
          enum: ["shake", "stir"],
          description: "'shake' for shaken/blended/foamy drinks, 'stir' for stirred/built drinks.",
        },
        { type: "null" },
      ],
    },
    pours: {
      anyOf: [
        {
          type: "array",
          description:
            "2 to 8 ordered ingredients. Liquids use ounces in 0.5 steps matching the chosen glass size; bitters use dashes (1-4); seasonings use pinches (1-2); garnishes use piece count (1-2). Put serving ice instructions in steps rather than pours unless shaved/slush ice is an explicit ingredient.",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              label: {
                type: "string",
                description:
                  "Ingredient name. Prefer exact BAR labels when matching standard items, or invent any real beverage ingredient (e.g. Matcha tea, Oat milk, Brown sugar syrup, Hibiscus tea, Mango puree, Tapioca pearls).",
              },
              category: {
                type: "string",
                enum: [
                  "liquors",
                  "liqueurs",
                  "wines",
                  "juices",
                  "mixers",
                  "syrups",
                  "other",
                  "bitters",
                  "seasonings",
                  "garnishes",
                ],
              },
              amount: {
                type: "number",
                description:
                  "Numeric amount: ounces for liquids (0.5 increments), or integer portions for bitters/seasonings/garnishes.",
              },
              color: {
                type: "string",
                description: "Authentic 6-digit hex color representing this ingredient's true liquid color (e.g. #CFE27D).",
              },
            },
            required: ["label", "category", "amount", "color"],
          },
        },
        { type: "null" },
      ],
    },
    steps: stringArray("3 to 5 clear, concise, actionable preparation steps tailored to this exact drink."),
    note: nullableString("One short serving, ice, rim, or balance tip."),
    tastingNotes: stringArray(
      "2 to 4 brief tasting descriptors (e.g., 'Crisp apple', 'Light tropical lift', 'Chilled').",
    ),
    character: {
      anyOf: [
        {
          type: "object",
          description: "Exactly three booleans describing the finished drink.",
          additionalProperties: false,
          properties: {
            healthy: { type: "boolean" },
            sweet: { type: "boolean" },
            boozy: { type: "boolean" },
          },
          required: ["healthy", "sweet", "boozy"],
        },
        { type: "null" },
      ],
    },
    followUps: stringArray("3 short one-tap refinement ideas specific to this drink (under 5 words each)."),
  },
  required: [
    "kind",
    "message",
    "question",
    "suggestions",
    "name",
    "glass",
    "method",
    "pours",
    "steps",
    "note",
    "tastingNotes",
    "character",
    "followUps",
  ],
} as const;

const GROQ_OUTPUT_RULES = `
The JSON schema requires every field. Set fields that do not apply to null.
- For a drink: set question and suggestions to null. Fill name, glass, method, pours, steps, note, tastingNotes, character and followUps.
- For a question: set name, glass, method, pours, steps, note, tastingNotes, character and followUps to null. Fill question and suggestions.
Return JSON only.
`;

type GroqMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

function buildMessages(message: string, context: AdvancedContext): GroqMessage[] {
  const messages: GroqMessage[] = [
    { role: "system", content: `${advancedSystemPrompt(context)}\n\n${GROQ_OUTPUT_RULES}` },
  ];

  for (const turn of (context.history ?? []).slice(-6)) {
    const text = turn.text.trim().slice(0, 280);
    if (!text) continue;
    messages.push({
      role: turn.role === "assistant" ? "assistant" : "user",
      content: turn.drinkName ? `${text} (Drink: ${turn.drinkName})` : text,
    });
  }

  messages.push({ role: "user", content: message });
  return messages;
}

export async function askGroqAssistant(
  message: string,
  options: {
    apiKey?: string;
    model?: string;
    context?: AdvancedContext;
    fetchImpl?: typeof fetch;
  } = {},
): Promise<AdvancedResult> {
  const text = message.trim().slice(0, MAX_MESSAGE);
  if (!text) {
    return { ok: false, status: 400, code: "failed", message: "Tell me what drink you want to make first." };
  }

  const key = options.apiKey?.trim();
  if (!key) {
    return {
      ok: false,
      status: 503,
      code: "not_configured",
      message: "The AI drink maker is not set up yet. Add the GROQ_API_KEY in the site Secrets.",
    };
  }

  const model = options.model?.trim() || DEFAULT_GROQ_MODEL;
  const context = options.context ?? {};
  const call = options.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await call(GROQ_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: buildMessages(text, context),
        temperature: 0.7,
        // gpt-oss spends tokens on reasoning, so keep room for the JSON after it.
        max_tokens: 3000,
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "pour_advanced_answer",
            strict: true,
            schema: GROQ_RESPONSE_SCHEMA,
          },
        },
      }),
      signal: controller.signal,
    });

    if (response.status === 429) {
      return {
        ok: false,
        status: 429,
        code: "busy",
        message: "The AI is busy right now. Try again in a moment.",
      };
    }

    if (response.status === 401 || response.status === 403) {
      return {
        ok: false,
        status: 503,
        code: "not_configured",
        message: "The AI drink maker API key is missing or invalid.",
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        status: 502,
        code: "failed",
        message: "The AI drink maker could not answer right now. Try again.",
      };
    }

    const payload = (await response.json().catch(() => null)) as {
      choices?: Array<{ message?: { content?: string } }>;
    } | null;
    const content = payload?.choices?.[0]?.message?.content;
    const draft = typeof content === "string" ? readAdvancedDraft(content) : null;

    if (!draft) {
      return {
        ok: false,
        status: 502,
        code: "failed",
        message: "The AI sent an unreadable reply. Try again.",
      };
    }

    return { ok: true, answer: answerFromDraft(draft, context) };
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    if (name === "AbortError") {
      return {
        ok: false,
        status: 504,
        code: "failed",
        message: "The AI took too long. Try again.",
      };
    }
    return {
      ok: false,
      status: 502,
      code: "failed",
      message: "The AI drink maker could not answer right now. Try again.",
    };
  } finally {
    clearTimeout(timer);
  }
}
