import { GoogleGenAI, ThinkingLevel, Type, type Schema } from "@google/genai";

import { CUSTOM_INGREDIENTS } from "@/lib/drink-catalogue";
import {
  BAR_ALIASES,
  fitPours,
  normalizeGlassLabel,
  planDrink,
  scalePoursToTarget,
  type PlannedDrink,
  type PlannedPour,
} from "@/lib/drink-builder";
import { GLASS_OZ, GLASSES } from "@/lib/glasses";
import { PORTION_CATEGORIES, listOf, methodFor, stepsFor } from "@/lib/drink-rules";
import type {
  AssistantCupPreference,
  AssistantDrinkSnapshot,
  AssistantHistoryTurn,
  AssistantMode,
  MixologyAnswer,
} from "@/lib/assistant-types";

/**
 * Server-only Gemini AI Drink Maker powered by @google/genai (gemini-3.5-flash-lite).
 * Keys remain strictly on the server and never reach the browser or APK.
 */

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const REQUEST_TIMEOUT_MS = 24000;
const MAX_MESSAGE = 600;

const VALID_LIQUID_CATEGORIES = new Set([
  "liquors",
  "liqueurs",
  "wines",
  "juices",
  "mixers",
  "syrups",
  "other",
]);
const VALID_CATEGORIES = new Set([
  ...VALID_LIQUID_CATEGORIES,
  "bitters",
  "seasonings",
  "garnishes",
  "ice",
]);
const ALCOHOL_CATEGORIES = new Set(["liquors", "liqueurs", "wines"]);
const NON_DRINK = new Set(["ice", "garnishes", "bitters", "seasonings"]);

const DEFAULT_COLOR_BY_CATEGORY: Record<string, string> = {
  liquors: "#D4EEF5",
  liqueurs: "#E89136",
  wines: "#8E3D43",
  juices: "#F2A33A",
  mixers: "#BCE5EF",
  syrups: "#D9C497",
  other: "#EFE6D2",
  bitters: "#7A3929",
  seasonings: "#C8A456",
  garnishes: "#42A86B",
  ice: "#CDEFF8",
};

const GLASS_GUIDE = GLASSES.map((g) => `${g.label} (${g.oz} oz)`).join(", ");
const BAR = CUSTOM_INGREDIENTS.map((item) => `${item.label} (${item.category})`).join(", ");

const CATALOGUE_BY_CLEAN_LABEL = new Map(
  CUSTOM_INGREDIENTS.map((item) => [cleanText(item.label), item] as const),
);
const CATALOGUE_BY_ID: Map<string, (typeof CUSTOM_INGREDIENTS)[number]> = new Map(
  CUSTOM_INGREDIENTS.map((item) => [item.id, item]),
);

function cleanText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function slugify(text: string): string {
  return (
    cleanText(text).replace(/\s+/g, "-").slice(0, 36) ||
    `custom-${Math.random().toString(36).slice(2, 7)}`
  );
}

export type DraftPourInput = {
  label?: string;
  category?: string;
  amount?: number;
  color?: string;
};

export type AdvancedDraft = {
  kind?: string;
  request?: string;
  name?: string;
  glass?: string;
  method?: string;
  pours?: DraftPourInput[];
  steps?: string[];
  message?: string;
  note?: string;
  question?: string;
  suggestions?: string[];
  tastingNotes?: string[];
  character?: { healthy?: boolean; sweet?: boolean; boozy?: boolean };
  followUps?: string[];
};

export type AdvancedContext = {
  mode?: AssistantMode;
  preferredGlass?: AssistantCupPreference;
  history?: AssistantHistoryTurn[];
  currentDrink?: AssistantDrinkSnapshot | null;
};

export type AdvancedResult =
  | { ok: true; answer: MixologyAnswer }
  | {
      ok: false;
      status: number;
      code: "not_configured" | "busy" | "failed";
      message: string;
    };

export type GeminiGenerateFn = (params: {
  model: string;
  contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }>;
  systemInstruction: string;
  responseSchema: Schema;
}) => Promise<{ text?: string }>;

const clip = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const askOne = (message: string, suggestions?: string[]): MixologyAnswer => ({
  kind: "question",
  message,
  ...(suggestions?.length ? { suggestions } : {}),
});

function sanitizeHexColor(raw: unknown, category: string): string {
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.toUpperCase();
    if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
      const r = trimmed[1]!;
      const g = trimmed[2]!;
      const b = trimmed[3]!;
      return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
    }
  }
  return DEFAULT_COLOR_BY_CATEGORY[category] ?? "#E89136";
}

function resolveCatalogueMatch(label: string): (typeof CUSTOM_INGREDIENTS)[number] | undefined {
  const cleaned = cleanText(label);
  if (!cleaned) return undefined;
  const direct = CATALOGUE_BY_CLEAN_LABEL.get(cleaned);
  if (direct) return direct;
  const aliasId = BAR_ALIASES[cleaned];
  if (aliasId) return CATALOGUE_BY_ID.get(aliasId);
  return undefined;
}

/**
 * Gemini structured JSON schema for bespoke drinks across any beverage category and glass size.
 */
const DRINK_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    kind: {
      type: Type.STRING,
      enum: ["drink", "question"],
      description: "Always return 'drink' unless the input is completely empty or pure gibberish.",
    },
    message: {
      type: Type.STRING,
      description: "Friendly 1-2 sentence bartender note describing the drink or answering the user.",
    },
    question: {
      type: Type.STRING,
      description: "Only when kind is 'question': one concise clarifying question.",
    },
    suggestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Only when kind is 'question': 2-3 short example prompts.",
    },
    name: {
      type: Type.STRING,
      description: "Creative, appealing short drink name (under 36 characters).",
    },
    glass: {
      type: Type.STRING,
      enum: GLASSES.map((g) => g.label),
      description:
        "Must match one of the exact glass names sized to the request (e.g., Jug for big jugs/pitchers/196oz batches, Tall glass for a 16oz everyday drink, Highball glass for 12oz drinks, Rocks glass for 8oz over-ice drinks, Mug for 12oz hot/warm drinks, Coupe glass/Martini glass/Wine glass/Flute glass for 6oz, Cocktail glass for 3.5oz).",
    },
    method: {
      type: Type.STRING,
      enum: ["shake", "stir"],
      description: "'shake' for shaken/blended/foamy drinks, 'stir' for stirred/built drinks.",
    },
    pours: {
      type: Type.ARRAY,
      description:
        "2 to 8 ordered ingredients. Liquids use ounces in 0.5 steps matching the chosen glass size; bitters use dashes (1-4); seasonings use pinches (1-2); garnishes use piece count (1-2). Put serving ice instructions in steps rather than pours unless shaved/slush ice is an explicit ingredient.",
      items: {
        type: Type.OBJECT,
        properties: {
          label: {
            type: Type.STRING,
            description:
              "Ingredient name. Prefer exact BAR labels when matching standard items, or invent any real beverage ingredient (e.g. Matcha tea, Oat milk, Brown sugar syrup, Hibiscus tea, Mango puree, Tapioca pearls).",
          },
          category: {
            type: Type.STRING,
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
            type: Type.NUMBER,
            description: "Numeric amount: ounces for liquids (0.5 increments), or integer portions for bitters/seasonings/garnishes.",
          },
          color: {
            type: Type.STRING,
            description: "Authentic 6-digit hex color representing this ingredient's true liquid color (e.g. #CFE27D).",
          },
        },
        required: ["label", "category", "amount", "color"],
      },
    },
    steps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "3 to 5 clear, concise, actionable preparation steps tailored to this exact drink.",
    },
    note: {
      type: Type.STRING,
      description: "One short serving, ice, rim, or balance tip.",
    },
    tastingNotes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "2 to 4 brief tasting descriptors (e.g., 'Crisp apple', 'Light tropical lift', 'Chilled').",
    },
    character: {
      type: Type.OBJECT,
      properties: {
        healthy: { type: Type.BOOLEAN },
        sweet: { type: Type.BOOLEAN },
        boozy: { type: Type.BOOLEAN },
      },
      required: ["healthy", "sweet", "boozy"],
    },
    followUps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "3 short one-tap refinement ideas specific to this drink (under 5 words each).",
    },
  },
  required: ["kind", "message"],
};

/**
 * Rich prompt giving Gemini full beverage freedom, cup-size math, ratio control, and mode constraints.
 */
export function advancedSystemPrompt(context: AdvancedContext = {}): string {
  const lines = [
    "You are Pour's Master Mixologist & Beverage Studio AI. You can invent and pour ANY drink a user describes: classic or original cocktails, zero-proof mocktails, big batch jugs/punches, dirty sodas, espresso/cold-brew/matcha/chai cafe drinks, boba milk teas, smoothies, dessert shakes, wellness tonics, or fridge/pantry ingredient mixes.",
    "",
    "CUP SIZES & BATCH PROPORTIONS (CRITICAL):",
    `Available glasses & full liquid capacities: ${GLASS_GUIDE}.`,
    "- Match the glass to what the user asks for! Examples:",
    "  * 'big jug', 'jug', 'pitcher', 'dispenser', 'punch', 'party batch', 'gallon', 'carafe' -> MUST use 'Jug' (196 oz) and scale liquid pours so total liquid is ~160–196 oz!",
    "  * 'tall', 'highball', 'collins', 'iced latte', 'smoothie', 'boba', 'soda', 'refresher' -> 'Highball glass' (~8–12 oz).",
    "  * 'rocks', 'tumbler', 'over ice', 'old fashioned', 'short cup' -> 'Rocks glass' (~5–8 oz).",
    "  * 'mug', 'hot', 'warm', 'steaming', 'chai', 'toddy', 'cider', 'mule' -> 'Mug' (~8–12 oz).",
    "  * 'coupe', 'sour', 'foamy' -> 'Coupe glass' (~4–6 oz).",
    "  * 'martini' -> 'Martini glass' (~4–6 oz).",
    "  * 'flute', 'champagne', 'prosecco' -> 'Flute glass' (~5–6 oz).",
    "  * 'wine', 'spritz', 'sangria' -> 'Wine glass' (~5–6 oz).",
    "  * 'mini', 'shot', 'sipper', 'cocktail glass' -> 'Cocktail glass' (~2.5–3.5 oz).",
    "- Obey proportion words strictly! For 'light X', 'splash of X', 'hint of X', or 'touch of X', give X only ~10–18% of the liquid volume while the primary/dominant ingredient gets ~75–88%. Example: a big jug of apple juice with light pineapple -> 'Jug' with 164 oz Apple juice and 32 oz Pineapple juice (total 196 oz).",
    "- Total liquid ounces MUST stay at or below the chosen glass's oz capacity, in 0.5 oz increments.",
    "- Do NOT put ice as a pour in 'pours' unless it is shaved/slush ice; instead describe ice in 'steps' so the glass liquid layers stay vibrant and clear.",
    "",
    "INGREDIENTS & CREATIVITY:",
    "- When an ingredient matches one in BAR below, reuse its exact BAR label and category.",
    "- When the user wants or needs something NOT in BAR (oat milk, ceremonial matcha, brown sugar syrup, hibiscus tea, mango puree, lychee juice, yogurt, espresso foam, root beer, cream cheese foam, ginger root, etc.), INCLUDE IT freely as a custom pour with an authentic hex color and accurate category!",
    "- Keep pours well-proportioned (2 to 7 ingredients). At least one pour must be a liquid drink category (liquors, liqueurs, wines, juices, mixers, syrups, or other).",
    "- Respect all dietary/allergy restrictions and no-alcohol requests strictly.",
    "- Only return kind='question' if the input has zero meaningful clues (e.g. random characters). For moods, ailments ('my head hurts'), themes ('butterbeer'), or 'surprise me', build a complete drink immediately.",
    "",
    `BAR: ${BAR}`,
  ];

  if (context.mode && context.mode !== "any") {
    const modeRules: Record<Exclude<AssistantMode, "any">, string> = {
      "zero-proof":
        "ACTIVE MODE: ZERO-PROOF. Absolutely NO alcoholic ingredients (no liquors, liqueurs, or wines). Set character.boozy = false.",
      cocktail:
        "ACTIVE MODE: CRAFT COCKTAIL. Design a balanced alcoholic cocktail unless the user explicitly overrides with non-alcoholic.",
      cafe:
        "ACTIVE MODE: CAFE & TEA. Focus on coffee, espresso, cold brew, matcha, tea, boba, foams, milks, and syrups (non-alcoholic unless asked).",
      wellness:
        "ACTIVE MODE: WELLNESS & HYDRATION. Focus on fresh juices, herbal teas, coconut water, botanicals, ginger/turmeric, and light natural sweeteners (set character.healthy = true, non-alcoholic unless asked).",
    };
    lines.push("", modeRules[context.mode]);
  }

  if (context.preferredGlass && context.preferredGlass !== "auto") {
    const targetOz = GLASS_OZ[context.preferredGlass] ?? 12;
    lines.push(
      `LOCKED GLASS PREFERENCE: The user selected '${context.preferredGlass}' (${targetOz} oz capacity). You MUST set glass = '${context.preferredGlass}' and scale liquid proportions cleanly to fit ~${targetOz} oz!`,
    );
  }

  if (context.currentDrink && context.currentDrink.pours.length > 0) {
    const summary = context.currentDrink.pours
      .map((p) => `${p.amount} ${PORTION_CATEGORIES.has(p.category) ? "part" : "oz"} ${p.label}`)
      .join(", ");
    lines.push(
      "",
      `CURRENT BENCH DRINK: '${context.currentDrink.name}' in ${context.currentDrink.glass} (${context.currentDrink.method}): ${summary}.`,
      "If the user asks to tweak, remix, scale up/down, make less sweet, remove alcohol, swap an ingredient, or adjust this drink, start from this current drink and modify it accurately. If they ask for a brand new unrelated drink, build the new drink fresh.",
    );
  }

  return lines.join("\n");
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

export function readAdvancedDraft(content: string): AdvancedDraft | null {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const parsed: unknown = JSON.parse(content.slice(start, end + 1));
    const draft = asRecord(parsed);
    if (!draft) return null;
    const text = (key: keyof AdvancedDraft) =>
      typeof draft[key] === "string" ? (draft[key] as string).trim() : "";

    const rawPours = Array.isArray(draft["pours"])
      ? draft["pours"]
          .map((item) => {
            const r = asRecord(item);
            if (!r) return null;
            const label = typeof r["label"] === "string" ? r["label"].trim() : "";
            if (!label) return null;
            return {
              label,
              category: typeof r["category"] === "string" ? r["category"].trim() : "other",
              amount: typeof r["amount"] === "number" ? r["amount"] : Number(r["amount"]) || 1,
              ...(typeof r["color"] === "string" ? { color: r["color"].trim() } : {}),
            } satisfies DraftPourInput;
          })
          .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
      : undefined;

    const strArray = (key: string, maxItems: number, maxLen: number) =>
      Array.isArray(draft[key])
        ? draft[key]
            .filter((item): item is string => typeof item === "string")
            .map((item) => item.trim().slice(0, maxLen))
            .filter(Boolean)
            .slice(0, maxItems)
        : undefined;

    const steps = strArray("steps", 8, 220);
    const suggestions = strArray("suggestions", 4, 80);
    const tastingNotes = strArray("tastingNotes", 4, 40);
    const followUps = strArray("followUps", 4, 60);
    const charObj = asRecord(draft["character"]);
    const next: AdvancedDraft = {
      kind: text("kind"),
      request: text("request"),
      name: text("name"),
      glass: text("glass"),
      method: text("method"),
      ...(rawPours?.length ? { pours: rawPours } : {}),
      ...(steps?.length ? { steps } : {}),
      message: text("message"),
      note: text("note"),
      question: text("question"),
      ...(suggestions?.length ? { suggestions } : {}),
      ...(tastingNotes?.length ? { tastingNotes } : {}),
      ...(charObj
        ? {
            character: {
              healthy: Boolean(charObj["healthy"]),
              sweet: Boolean(charObj["sweet"]),
              boozy: Boolean(charObj["boozy"]),
            },
          }
        : {}),
      ...(followUps?.length ? { followUps } : {}),
    };
    // A question reply can carry its text only in `message`, which the schema requires.
    return next.pours?.length || next.request || next.question || next.kind === "question"
      ? next
      : null;
  } catch {
    return null;
  }
}

function buildStructuredPlan(
  draft: AdvancedDraft,
  context: AdvancedContext = {},
): MixologyAnswer {
  const rawPours = draft.pours ?? [];
  if (!rawPours.length) {
    return askOne("Tell me what flavors, mood, or ingredients you'd like in your drink.");
  }

  const seenIds = new Set<string>();
  let pours: PlannedPour[] = [];

  for (const item of rawPours.slice(0, 10)) {
    const labelRaw = clip(item.label, 48);
    if (!labelRaw) continue;
    const matched = resolveCatalogueMatch(labelRaw);

    let category = (item.category ?? "").toLowerCase().trim();
    if (!VALID_CATEGORIES.has(category)) {
      category = matched?.category ?? "other";
    }

    // Strict zero-proof guard when active mode forbids alcohol
    if (context.mode === "zero-proof" && ALCOHOL_CATEGORIES.has(category)) {
      continue;
    }

    const isPortion = PORTION_CATEGORIES.has(category);
    const isIce = category === "ice";
    const rawAmount = typeof item.amount === "number" && Number.isFinite(item.amount) ? item.amount : 1;
    let amount: number;
    if (isPortion) {
      amount = Math.max(1, Math.min(8, Math.round(rawAmount)));
    } else if (isIce) {
      amount = Math.max(0.5, Math.min(4, Math.round(rawAmount * 2) / 2));
    } else {
      amount = Math.max(0.5, Math.min(196, Math.round(rawAmount * 2) / 2));
    }

    const useMatched =
      matched &&
      (matched.category === category ||
        cleanText(matched.label) === cleanText(labelRaw));

    let id = useMatched ? matched.id : `ai-${slugify(labelRaw)}`;
    if (seenIds.has(id)) {
      id = `${id}-${pours.length + 1}`;
    }
    seenIds.add(id);

    pours.push({
      id,
      label: useMatched ? matched.label : labelRaw,
      color: useMatched ? matched.color : sanitizeHexColor(item.color, category),
      category: useMatched ? matched.category : category,
      amount,
      known: Boolean(useMatched),
    });
  }

  const drinkPours = pours.filter((pour) => !NON_DRINK.has(pour.category));
  if (!drinkPours.length) {
    return askOne("I need at least one liquid base—like juice, espresso, milk, soda, or a spirit.");
  }

  const chosenGlassInput =
    context.preferredGlass && context.preferredGlass !== "auto"
      ? context.preferredGlass
      : draft.glass || "Highball glass";
  const glass = normalizeGlassLabel(chosenGlassInput);
  const maxOz = GLASS_OZ[glass] ?? 12;

  const method: "shake" | "stir" =
    draft.method === "shake" || draft.method === "stir"
      ? draft.method
      : methodFor(pours);

  const liquidTotalBeforeScale = pours
    .filter((p) => !PORTION_CATEGORIES.has(p.category) && p.category !== "ice")
    .reduce((sum, p) => sum + p.amount, 0);

  if (liquidTotalBeforeScale > maxOz) {
    pours = fitPours(pours, maxOz);
  } else if (glass === "Jug" && liquidTotalBeforeScale < maxOz * 0.4) {
    pours = scalePoursToTarget(pours, maxOz);
  } else if (
    context.preferredGlass &&
    context.preferredGlass !== "auto" &&
    liquidTotalBeforeScale < maxOz * 0.35
  ) {
    pours = scalePoursToTarget(pours, maxOz);
  }

  const finalLiquidTotal = pours
    .filter((p) => !PORTION_CATEGORIES.has(p.category) && p.category !== "ice")
    .reduce((sum, p) => sum + p.amount, 0);

  if (method === "stir") {
    pours = pours.filter((p) => {
      if (p.category !== "ice") return true;
      return finalLiquidTotal + p.amount * 8 <= maxOz;
    });
  }

  const totalOz =
    Math.round(
      pours.reduce((sum, p) => {
        if (!PORTION_CATEGORIES.has(p.category) && p.category !== "ice") return sum + p.amount;
        if (p.category === "ice" && method === "stir") return sum + p.amount * 8;
        return sum;
      }, 0) * 10,
    ) / 10;

  const name = clip(draft.name, 42) || "Custom AI Creation";
  const steps =
    draft.steps && draft.steps.length >= 2
      ? draft.steps.slice(0, 6)
      : stepsFor(pours, method, glass);

  const plan: PlannedDrink = {
    name,
    pours,
    totalOz,
    method,
    glass,
    steps,
  };

  const hasAlcohol = pours.some((p) => ALCOHOL_CATEGORIES.has(p.category));
  const character = {
    healthy: Boolean(draft.character?.healthy),
    sweet: Boolean(draft.character?.sweet),
    boozy: hasAlcohol ? Boolean(draft.character?.boozy ?? true) : false,
  };

  const labels = drinkPours.map((pour) => pour.label);
  const shown = labels.length > 3 ? `${labels.slice(0, 3).join(", ")} and more` : listOf(labels);
  const fallbackMsg = `Crafted ${name} with ${shown} in a ${glass.toLowerCase()} (${totalOz} oz).`;

  return {
    kind: "drink",
    message: clip(draft.message, 420) || fallbackMsg,
    note: clip(draft.note, 220) || "Taste and adjust sweetness or acidity before serving.",
    plan,
    ...(draft.tastingNotes?.length ? { tastingNotes: draft.tastingNotes.slice(0, 4) } : {}),
    character,
    ...(draft.followUps?.length ? { followUps: draft.followUps.slice(0, 3) } : {}),
  };
}

/**
 * Turns a structured Gemini draft or bar-string draft into a validated MixologyAnswer.
 */
export function answerFromDraft(
  draft: AdvancedDraft,
  context: AdvancedContext = {},
): MixologyAnswer {
  const question = clip(draft.question, 260);
  if (draft.kind === "question" || (question && !draft.pours?.length && !draft.request)) {
    return askOne(
      question || "Tell me a flavor, mood, drink style, or ingredients you'd like.",
      draft.suggestions,
    );
  }

  if (draft.pours && draft.pours.length > 0) {
    return buildStructuredPlan(draft, context);
  }

  const request = clip(draft.request, 300);
  const plan = request ? planDrink(request, CUSTOM_INGREDIENTS) : null;
  if (!plan) {
    return askOne("I could not find a drink ingredient in that. Tell me what flavors or ingredients you have.");
  }

  const drinkPours = plan.pours.filter((pour) => !NON_DRINK.has(pour.category));
  if (!drinkPours.length) {
    return askOne("I need a drink base, not only ice or a garnish. Try juice, espresso, soda, or a spirit.");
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

function buildConversationContents(
  message: string,
  history: AssistantHistoryTurn[] = [],
) {
  const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];
  for (const turn of history.slice(-6)) {
    const clean = clip(turn.text, 280);
    if (!clean) continue;
    contents.push({
      role: turn.role === "assistant" ? "model" : "user",
      parts: [{ text: turn.drinkName ? `${clean} (Drink: ${turn.drinkName})` : clean }],
    });
  }
  contents.push({
    role: "user",
    parts: [{ text: message }],
  });
  return contents;
}

/**
 * Generates a custom drink from any natural-language user description using Gemini AI.
 */
export async function askAdvancedAssistant(
  message: string,
  options: {
    apiKey?: string;
    model?: string;
    generateContent?: GeminiGenerateFn;
    context?: AdvancedContext;
  } = {},
): Promise<AdvancedResult> {
  const text = message.trim().slice(0, MAX_MESSAGE);
  if (!text) {
    return { ok: false, status: 400, code: "failed", message: "Tell me what drink you want to make first." };
  }

  const geminiKey =
    options.apiKey !== undefined ? options.apiKey.trim() : process.env["GEMINI_API_KEY"]?.trim();
  if (!geminiKey && !options.generateContent) {
    return {
      ok: false,
      status: 503,
      code: "not_configured",
      message: "Gemini AI drink maker needs a server GEMINI_API_KEY configured.",
    };
  }

  const context = options.context ?? {};
  const model = options.model ?? DEFAULT_GEMINI_MODEL;
  const contents = buildConversationContents(text, context.history);
  const systemInstruction = advancedSystemPrompt(context);

  const invokeGemini: GeminiGenerateFn =
    options.generateContent ??
    (async (params) => {
      const ai = new GoogleGenAI({
        apiKey: geminiKey!,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } },
      });
      const response = await ai.models.generateContent({
        model: params.model,
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
          responseMimeType: "application/json",
          responseSchema: params.responseSchema,
          // A drink plan is a structured extraction task, so minimal thinking is enough.
          // It also keeps the answer fast and cheap on Flash-Lite.
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        },
      });
      return response.text === undefined ? {} : { text: response.text };
    });

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const responsePromise = invokeGemini({
      model,
      contents,
      systemInstruction,
      responseSchema: DRINK_RESPONSE_SCHEMA,
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error("TIMEOUT")), REQUEST_TIMEOUT_MS);
    });

    const response = await Promise.race([responsePromise, timeoutPromise]);
    const rawText = response.text ?? "";
    const draft = readAdvancedDraft(rawText);
    if (!draft) {
      return {
        ok: false,
        status: 502,
        code: "failed",
        message: "Gemini AI sent an unreadable response. Try asking again.",
      };
    }
    return { ok: true, answer: answerFromDraft(draft, context) };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    const status =
      error && typeof error === "object" && "status" in error
        ? Number((error as { status?: unknown }).status)
        : 0;
    if (status === 429 || /rate|quota|429/i.test(msg)) {
      return {
        ok: false,
        status: 429,
        code: "busy",
        message: "Gemini AI is busy right now. Try again in a moment.",
      };
    }
    if (status === 401 || status === 403 || /api key|permission|unauth/i.test(msg)) {
      return {
        ok: false,
        status: 503,
        code: "not_configured",
        message: "Gemini AI API key is missing or invalid.",
      };
    }
    if (msg === "TIMEOUT") {
      return {
        ok: false,
        status: 504,
        code: "failed",
        message: "Gemini AI took too long. Try again.",
      };
    }
    return {
      ok: false,
      status: 502,
      code: "failed",
      message: "Gemini AI could not craft that drink right now. Try again.",
    };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}
