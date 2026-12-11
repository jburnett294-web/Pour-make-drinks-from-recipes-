import { BAR_ALIASES, planDrink, type CatalogueItem, type PlannedDrink } from "./drink-builder";
import { listOf } from "./drink-rules";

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

type Classic = { name: string; test: RegExp; request: string };

// A short book of drinks people ask for by name.
const CLASSICS: Classic[] = [
  { name: "Margarita", test: /\bmargarita\b/i, request: "tequila, lime juice and triple sec" },
  { name: "Mojito", test: /\bmojito\b/i, request: "white rum, lime juice, mint leaves, club soda and simple syrup" },
  { name: "Gin and tonic", test: /\bgin and tonic\b/i, request: "gin and tonic water" },
  { name: "Whiskey sour", test: /\bwhiskey sour\b/i, request: "bourbon, lemon juice and simple syrup" },
  { name: "Negroni", test: /\bnegroni\b/i, request: "gin, campari and sweet vermouth" },
  { name: "Old fashioned", test: /\bold fashioned\b/i, request: "bourbon, simple syrup and aromatic bitters" },
  { name: "Daiquiri", test: /\bdaiquiri\b/i, request: "white rum, lime juice and simple syrup" },
  { name: "Moscow mule", test: /\bmoscow mule\b/i, request: "vodka, lime juice and ginger beer" },
  { name: "Cosmopolitan", test: /\bcosmopolitan\b/i, request: "vodka, triple sec, cranberry juice and lime juice" },
  { name: "Mai Tai", test: /\bmai tai\b/i, request: "white rum, orange liqueur, lime juice and orgeat" },
  { name: "Paloma", test: /\bpaloma\b/i, request: "tequila, grapefruit juice, lime juice and club soda" },
  { name: "Espresso martini", test: /\bespresso martini\b/i, request: "vodka, coffee liqueur, espresso and simple syrup" },
  { name: "Piña colada", test: /\bpi(?:ñ|n)a colada\b/i, request: "white rum, pineapple juice and coconut cream" },
  { name: "Aperol spritz", test: /\baperol spritz\b/i, request: "aperol, sparkling wine and club soda" },
  { name: "Bloody Mary", test: /\bbloody mary\b/i, request: "vodka, tomato juice, lemon juice and salt" },
  { name: "Mimosa", test: /\bmimosa\b/i, request: "orange juice and sparkling wine" },
  { name: "French 75", test: /\bfrench 75\b/i, request: "gin, lemon juice, simple syrup and sparkling wine" },
  { name: "Sidecar", test: /\bsidecar\b/i, request: "brandy, triple sec and lemon juice" },
];

const VIRGIN_CLASSICS: Classic[] = [
  { name: "Virgin mojito", test: /\bvirgin mojito\b/i, request: "lime juice, mint leaves, club soda and simple syrup" },
  { name: "Virgin margarita", test: /\bvirgin margarita\b/i, request: "lime juice, orange juice and club soda" },
  { name: "Shirley Temple", test: /\bshirley temple\b/i, request: "ginger ale, grenadine and lime juice" },
];

const MOOD_WORDS =
  /\b(?:something|anything|some|any|sweet|sugary|dessert|refreshing|fresh|light|fizzy|sour|tart|strong|no|non[- ]?alcoholic|alcohol|virgin|mocktail|sober|surprise|random|me|please|make|could|you|what|can|i|want|would|like|a|an|the|my|have|got|with|and|or|drink|drinks|cocktail|cocktails)\b/gi;

const escapePattern = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

type Part = { text: string; item?: CatalogueItem };

/**
 * Splits a message into plain words and whole bar names.
 * A mood word inside a bar name, like "sweet vermouth", stays with the name.
 * The bar list and its aliases are the one source of names.
 */
function splitBarNames(text: string, catalogue: readonly CatalogueItem[]): Part[] {
  const items = new Map<string, CatalogueItem>();
  for (const item of catalogue) items.set(item.label.toLowerCase(), item);
  for (const [name, id] of Object.entries(BAR_ALIASES)) {
    const item = catalogue.find((entry) => entry.id === id);
    if (item && !items.has(name)) items.set(name, item);
  }
  const names = [...items.keys()].sort((a, b) => b.length - a.length).map(escapePattern);
  if (!names.length) return [{ text }];
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}])(${names.join("|")})(?![\\p{L}\\p{N}])`,
    "giu",
  );
  return text
    .split(pattern)
    .map((part, index) => {
      if (index % 2 === 0) return { text: part };
      const item = items.get(part.toLowerCase());
      return item ? { text: part, item } : { text: part };
    })
    .filter((part) => part.text.length > 0);
}

function clean(text: string): string {
  return text
    .replace(MOOD_WORDS, " ")
    .replace(/[^a-zA-Z0-9ñáéíóúü ]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function question(message: string): MixologyAnswer {
  return { kind: "question", message };
}

function findClassic(text: string, list: readonly Classic[]): Classic | undefined {
  return list.find((classic) => classic.test.test(text));
}

function withoutAlcohol(text: string, catalogue: readonly CatalogueItem[]): string {
  return splitBarNames(text, catalogue)
    .filter((part) => !part.item || !ALCOHOL.has(part.item.category))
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
  const plain = parts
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
  const fromText = parts
    .map((part) => (part.item ? part.text : clean(part.text)))
    .filter(Boolean)
    .join(" ")
    .trim();
  let query = virgin?.request ?? classic?.request ?? fromText;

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
    else if (!wantsNoAlcohol) query = `${query}, lime juice, club soda`;
  }

  if (!query.trim()) {
    return question("I need one ingredient to start. Tell me something in your fridge, like lime, mint or gin.");
  }

  const plan = planDrink(query, catalogue);
  if (!plan) {
    return question("I could not find an ingredient in that. Try a simple list, like gin, lime and soda.");
  }

  if (classic) plan.name = classic.name;
  if (virgin) plan.name = virgin.name;

  const ingredients = plan.pours.filter((pour) => pour.category !== "ice").map((pour) => pour.label);
  if (!ingredients.length) {
    return question("I need a drink ingredient, not only ice. Try gin, lime or juice.");
  }
  const shown =
    ingredients.length > 3
      ? `${ingredients.slice(0, 3).join(", ")} and more`
      : listOf(ingredients);
  const method = plan.method === "shake" ? "Shake" : "Stir";
  const message = wantsSurprise
    ? `Here is a good place to start: a ${plan.name}. It uses ${shown}. ${method} it, then pour it into a ${plan.glass.toLowerCase()}.`
    : `I built a ${plan.name} from ${shown}. ${method} it, then pour it into a ${plan.glass.toLowerCase()}.`;

  return {
    kind: "drink",
    message,
    note: tipFor(plan, Boolean(wantsNoAlcohol)),
    plan,
  };
}
