import { BAR_ALIASES, planDrink, type CatalogueItem, type PlannedDrink } from "./drink-builder";
import { listOf } from "./drink-rules";
import { LEARNED_CLASSICS, LEARNED_MOODS, type LearnedMood } from "./offline-classics";

/**
 * The built-in mixology helper. It reads a sentence, picks a drink, and
 * explains how to make it. No network and no model: the same bar list and
 * planner that pour the glass do the thinking.
 */

export type MixologyAnswer =
  | {
      kind: "question";
      message: string;
    }
  | {
      kind: "drink";
      message: string;
      note: string;
      plan: PlannedDrink;
    };

export const MIXOLOGY_PROMPTS = [
  "Gin, lime and soda",
  "Something sweet",
  "No alcohol",
  "Surprise me",
] as const;

const ALCOHOL = new Set(["liquors", "liqueurs", "wines"]);
const FRUIT_BASE = "lime juice, orange juice and club soda";

type Classic = { name: string; test: RegExp; request: string; note?: string };

const escapePattern = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Lowercase, no accents or apostrophes, so a name matches the way people type it. */
function normalized(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim();
}

const phrasePattern = (phrase: string) => escapePattern(phrase).replace(/ /g, "\\s+");

/** Matches a whole drink or mood name, so "martini" does not read "espresso martini". */
const nameTest = (names: readonly string[]) =>
  new RegExp(`(?:^|[^a-z0-9])(?:${names.map(phrasePattern).join("|")})(?![a-z0-9])`, "i");

// Drinks people ask for by name, with the recipes and tips the Advanced
// assistant gave for them. The longest name wins, so "espresso martini"
// is not read as "martini".
const CLASSICS: Classic[] = [...LEARNED_CLASSICS]
  .sort(
    (a, b) =>
      Math.max(...b.match.map((name) => name.length)) -
      Math.max(...a.match.map((name) => name.length)),
  )
  .map((drink) => ({
    name: drink.name,
    test: nameTest(drink.match),
    request: drink.request,
    note: drink.note,
  }));

const VIRGIN_CLASSICS: Classic[] = [
  {
    name: "Virgin mojito",
    test: nameTest(["virgin mojito"]),
    request: "lime juice, mint leaves, club soda and simple syrup",
  },
  {
    name: "Virgin margarita",
    test: nameTest(["virgin margarita"]),
    request: "lime juice, orange juice and club soda",
  },
  {
    name: "Shirley Temple",
    test: nameTest(["shirley temple"]),
    request: "ginger ale, grenadine and lime juice",
  },
];

const MOOD_TESTS = LEARNED_MOODS.map((mood) => ({ mood, test: nameTest(mood.words) }));

const MOOD_WORDS =
  /\b(?:something|anything|some|any|sweet|sugary|dessert|refreshing|fresh|light|fizzy|sour|tart|strong|no|non[- ]?alcoholic|alcohol|virgin|mocktail|sober|surprise|random|me|please|make|could|you|what|can|i|want|would|like|a|an|the|my|have|got|with|and|or|drink|drinks|cocktail|cocktails)\b/gi;

// The learned mood words come from one list, so a new mood cleans up too.
const LEARNED_MOOD_WORDS = new RegExp(
  `\\b(?:${LEARNED_MOODS.flatMap((mood) => mood.words.map(escapePattern)).join("|")})\\b`,
  "gi",
);

// Words just before a bar name that take that name away: "no gin", "without lime".
const EXCLUSION_BEFORE =
  /(?:\bno|\bwithout|\bhold|\bskip|\bavoid|\ballergic to|\bcan(?:not|'t) (?:have|drink|use)|\bcan not (?:have|drink|use)|\bdo not (?:have|want|like)|\bdon'?t (?:have|want|like)|\bdoesn'?t have)\s+(?:(?:the|any|more)\s+)?$/i;

type Part = { text: string; item?: CatalogueItem };

/** One index of bar labels and aliases, so every reader finds the same names. */
function barNames(catalogue: readonly CatalogueItem[]): Map<string, CatalogueItem> {
  const items = new Map<string, CatalogueItem>();
  for (const item of catalogue) items.set(item.label.toLowerCase(), item);
  for (const [name, id] of Object.entries(BAR_ALIASES)) {
    const item = catalogue.find((entry) => entry.id === id);
    if (item && !items.has(name)) items.set(name, item);
  }
  return items;
}

function barNamePattern(items: Map<string, CatalogueItem>, flags: string): RegExp {
  const names = [...items.keys()].sort((a, b) => b.length - a.length).map(escapePattern);
  return new RegExp(`(?<![\\p{L}\\p{N}])(${names.join("|")})(?![\\p{L}\\p{N}])`, flags);
}

/**
 * Splits a message into plain words and whole bar names.
 * A mood word inside a bar name, like "sweet vermouth", stays with the name.
 * The bar list and its aliases are the one source of names.
 */
function splitBarNames(text: string, catalogue: readonly CatalogueItem[]): Part[] {
  const items = barNames(catalogue);
  if (!items.size) return [{ text }];
  return text
    .split(barNamePattern(items, "giu"))
    .map((part, index) => {
      if (index % 2 === 0) return { text: part };
      const item = items.get(part.toLowerCase());
      return item ? { text: part, item } : { text: part };
    })
    .filter((part) => part.text.length > 0);
}

/** Bar items the message says to leave out. */
function excludedBarItems(
  text: string,
  catalogue: readonly CatalogueItem[],
): Map<string, CatalogueItem> {
  const items = barNames(catalogue);
  const found = new Map<string, CatalogueItem>();
  if (!items.size) return found;
  for (const match of text.matchAll(barNamePattern(items, "giu"))) {
    const before = text.slice(Math.max(0, (match.index ?? 0) - 32), match.index).trimEnd();
    const item = items.get(match[0].toLowerCase());
    if (item && EXCLUSION_BEFORE.test(`${before} `)) found.set(item.id, item);
  }
  return found;
}

function clean(text: string): string {
  return text
    .replace(MOOD_WORDS, " ")
    .replace(LEARNED_MOOD_WORDS, " ")
    .replace(/[^a-zA-Z0-9ñáéíóúü ]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function question(message: string): MixologyAnswer {
  return { kind: "question", message };
}

function findClassic(text: string, list: readonly Classic[]): Classic | undefined {
  const plain = normalized(text);
  return list.find((classic) => classic.test.test(plain));
}

/** A mood starter, used only when the message names no bar item. */
function findMood(text: string): LearnedMood | undefined {
  const plain = normalized(text);
  return MOOD_TESTS.find((entry) => entry.test.test(plain))?.mood;
}

function withoutAlcohol(text: string, catalogue: readonly CatalogueItem[]): string {
  return splitBarNames(text, catalogue)
    .filter((part) => !part.item || !ALCOHOL.has(part.item.category))
    .map((part) => part.text)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function withoutExcluded(
  text: string,
  catalogue: readonly CatalogueItem[],
  excluded: Map<string, CatalogueItem>,
): string {
  return splitBarNames(text, catalogue)
    .filter((part) => !part.item || !excluded.has(part.item.id))
    .map((part) => part.text)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

const FIZZY_MIXER = /soda|tonic|sparkling|ginger (?:ale|beer)|lemon-lime|cola/i;

function tipFor(plan: PlannedDrink, noAlcohol: boolean): string {
  if (noAlcohol) return "No alcohol in this one. Serve it very cold.";
  if (plan.pours.some((pour) => /lime|lemon|grapefruit|yuzu/i.test(pour.label))) {
    return "Squeeze the citrus fresh, just before you serve.";
  }
  if (plan.pours.some((pour) => pour.category === "mixers" && FIZZY_MIXER.test(pour.label))) {
    return "Add the mixer last, so it keeps its bubbles.";
  }
  if (plan.method === "shake") return "Shake hard with ice, then strain it into the glass.";
  return "Stir with ice until the glass feels cold.";
}

/**
 * Answers one message. The helper always answers with a drink plan or a
 * short question, so the screen never shows an empty answer.
 */
export function askMixology(request: string, catalogue: readonly CatalogueItem[]): MixologyAnswer {
  const text = request.trim();
  if (!text) {
    return question("Tell me what you have, or ask for an idea. Try gin, lime and soda.");
  }

  const parts = splitBarNames(text, catalogue);
  const excluded = excludedBarItems(text, catalogue);
  const kept = excluded.size
    ? parts.filter((part) => !part.item || !excluded.has(part.item.id))
    : parts;
  const plain = kept
    .filter((part) => !part.item)
    .map((part) => part.text)
    .join(" ");
  const wantsNoAlcohol = /\b(?:no alcohol|non[- ]?alcoholic|virgin|mocktail|sober)\b/i.test(plain);
  const wantsSweet = /\b(?:sweet|sugary|dessert)\b/i.test(plain);
  const wantsSour = /\b(?:sour|tart)\b/i.test(plain);
  const wantsRefreshing = /\b(?:refreshing|fresh|light|fizzy)\b/i.test(plain);
  const wantsSurprise = /\b(?:surprise|anything|random|dealer.?s choice)\b/i.test(plain);

  const alcoholClassic = findClassic(text, CLASSICS);
  const virgin = wantsNoAlcohol ? findClassic(text, VIRGIN_CLASSICS) : undefined;
  const classic = wantsNoAlcohol ? undefined : alcoholClassic;
  const hasBarItem = parts.some((part) => part.item);
  // A mood alone has no ingredient, so the learned starter supplies one.
  const mood = wantsNoAlcohol || hasBarItem ? undefined : findMood(plain);
  const fromText = kept
    // When the guest leaves a bar item out, only the named items set the drink.
    .filter((part) => (excluded.size ? Boolean(part.item) : true))
    .map((part) => (part.item ? part.text : clean(part.text)))
    .filter(Boolean)
    .join(" ")
    .trim();
  let query = virgin?.request ?? classic?.request ?? fromText;
  if (!classic && !virgin && mood) query = mood.request;

  // A mood with no ingredient still needs something to pour.
  if (!query.trim() && wantsSweet) query = "lime juice and orange juice";
  if (!query.trim() && wantsRefreshing) query = "lime juice and club soda";

  if (wantsNoAlcohol) {
    query = withoutAlcohol(query, catalogue);
    if (alcoholClassic && !virgin) query = FRUIT_BASE;
    if (!query.trim()) query = FRUIT_BASE;
    if (!/\b(?:soda|tonic|ginger|cola|water|ale)\b/i.test(query)) query = `${query}, club soda`;
    if (!/\b(?:lime|lemon|grapefruit|orange|yuzu)\b/i.test(query)) query = `${query}, lime juice`;
  }

  if (wantsSweet) query = `${query}, simple syrup`;
  if (wantsSour) query = `${query}, lime juice`;
  if (wantsRefreshing) query = `${query}, club soda`;

  if (wantsSurprise) {
    if (!query.trim()) query = "gin, lime juice and club soda";
    else if (!wantsNoAlcohol && !mood) query = `${query}, lime juice, club soda`;
  }

  if (excluded.size) query = withoutExcluded(query, catalogue, excluded);

  if (!query.trim()) {
    if (excluded.size) {
      return question(
        `I can leave out ${listOf([...excluded.values()].map((item) => item.label))}. Tell me another ingredient you can have.`,
      );
    }
    return question(
      "I need one ingredient to start. Tell me something in your fridge, like lime, mint or gin.",
    );
  }

  const plan = planDrink(query, catalogue);
  if (!plan) {
    return question(
      "I could not find an ingredient in that. Try a simple list, like gin, lime and soda.",
    );
  }

  if (classic) plan.name = classic.name;
  else if (virgin) plan.name = virgin.name;
  else if (mood) plan.name = mood.name;

  const ingredients = plan.pours
    .filter((pour) => pour.category !== "ice")
    .map((pour) => pour.label);
  if (!ingredients.length) {
    return question("I need a drink ingredient, not only ice. Try gin, lime or juice.");
  }
  const shown =
    ingredients.length > 3 ? `${ingredients.slice(0, 3).join(", ")} and more` : listOf(ingredients);
  const method = plan.method === "shake" ? "Shake" : "Stir";
  const room = /^[aeiou]/i.test(plan.name) ? "an" : "a";
  const idea = Boolean(wantsSurprise || mood);
  const message = idea
    ? `Here is a good place to start: ${room} ${plan.name}. It uses ${shown}. ${method} it, then pour it into a ${plan.glass.toLowerCase()}.`
    : `I built ${room} ${plan.name} from ${shown}. ${method} it, then pour it into a ${plan.glass.toLowerCase()}.`;
  // The Advanced answer brings a tip for the drink; fall back to the local rule.
  const learnedNote = classic?.note || mood?.note || "";

  return {
    kind: "drink",
    message,
    note: wantsNoAlcohol ? tipFor(plan, true) : learnedNote || tipFor(plan, false),
    plan,
  };
}
