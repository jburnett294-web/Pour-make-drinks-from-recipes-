import {
  AMOUNT_BY_CATEGORY,
  CAPACITY,
  GLASS_OZ,
  PORTION_CATEGORIES,
  glassFor,
  methodFor,
  stepsFor,
  totalOzOf,
} from "./drink-rules";

/**
 * Reads what someone says they have and plans a drink from it.
 * Every rule here is pure: no React and no browser, so it can be tested alone.
 */

export type CatalogueItem = { id: string; label: string; color: string; category: string };

export type PlannedPour = {
  id: string;
  label: string;
  color: string;
  category: string;
  /** Ounces for a liquid, or a portion count for a garnish, bitters or seasoning. */
  amount: number;
  /** False when the word was not in the bar list, so the planner guessed it. */
  known: boolean;
};

export type PlannedDrink = {
  name: string;
  pours: PlannedPour[];
  totalOz: number;
  method: "shake" | "stir";
  glass: string;
  steps: string[];
};

/** A guessed ingredient is poured as a juice or a mixer would be. */
const GUESSED_AMOUNT = 2;
const GUESSED_COLORS = ["#E95765", "#F2A33A", "#64A83C", "#9273B8", "#D88434", "#3C8DCE"];

// Words that say nothing about what is in the house.
const FILLER = new Set(
  (
    "hey hi hello i ive we you your my me us have has got some a an the and with plus also of out that this " +
    "these those there is are was were what can could should would make made do does to for in on at from it " +
    "its please thanks thank want wanna looking look use using anything something any ideas idea recipe recipes " +
    "drink drinks cocktail cocktails bar fridge kitchen home household pantry ingredients ingredient list here " +
    "them they be will juice juices left leftover bottle bottles can cans cup cups oz ml splash little bit fresh " +
    "frozen ripe cold warm hot big small large medium tiny short light heavy mostly dominant dominate extra double " +
    "touch hint dash half equal part parts good great nice " +
    // Glass words say how to serve the drink, not what is in it.
    "glass glasses rocks tumbler highball collins coupe martini cocktail tall flute wine mug dispenser pumpkin jug " +
    "pitcher carafe bowl gallon cooler old fashioned serve served nick nora"
  ).split(" "),
);

const LIGHT_MODIFIER = new Set(["light", "splash", "touch", "hint", "little", "dash"]);
const HEAVY_MODIFIER = new Set(["mostly", "dominant", "dominate", "extra", "double"]);

/** The glass a request names, if it names one. */
const GLASS_NAMES: Array<[RegExp, string]> = [
  [/\b(?:dispenser|pumpkin|jug|pitcher|carafe|punch\s*bowl|gallon|cooler)\b/, "Jug"],
  [/\b(?:rocks|tumbler|lowball)\b|\bold fashioned\b/, "Rocks glass"],
  [/\b(?:highball|collins)\b|\btall\s+(?:glass|cup)\b/, "Highball glass"],
  [/\bflute\b|\bchampagne\s+glass\b/, "Flute glass"],
  [/\bcoupe\b/, "Coupe glass"],
  [/\bmartini\b/, "Martini glass"],
  [/\bwine\s+glass\b/, "Wine glass"],
  [/\bmug\b|\bcopper\s+mug\b/, "Mug"],
  [/\bcocktail\s+glass\b|\bnick\s+and\s+nora\b/, "Cocktail glass"],
];

export function normalizeGlassLabel(name: string): string {
  const cleanName = name.trim().toLowerCase();
  if (!cleanName) return "Highball glass";
  for (const label of Object.keys(GLASS_OZ)) {
    if (label.toLowerCase() === cleanName) return label;
  }
  for (const [test, glass] of GLASS_NAMES) {
    if (test.test(cleanName)) return glass;
  }
  if (/rocks|old/i.test(cleanName)) return "Rocks glass";
  if (/cocktail|nick/i.test(cleanName)) return "Cocktail glass";
  if (/coupe/i.test(cleanName)) return "Coupe glass";
  if (/martini/i.test(cleanName)) return "Martini glass";
  if (/flute|champagne/i.test(cleanName)) return "Flute glass";
  if (/wine/i.test(cleanName)) return "Wine glass";
  if (/mug/i.test(cleanName)) return "Mug";
  if (/jug|pitcher|dispenser|punch|gallon/i.test(cleanName)) return "Jug";
  return "Highball glass";
}

function askedGlass(text: string): string | null {
  for (const [test, glass] of GLASS_NAMES) if (test.test(text)) return glass;
  return null;
}

/** How much of a full glass is spirit; the juices and mixers take the rest. */
const SPIRIT_SHARE: Record<string, number> = {
  "Cocktail glass": 1.5,
  "Rocks glass": 2,
  "Highball glass": 2.5,
  "Coupe glass": 1.5,
  "Martini glass": 2,
  "Flute glass": 1.5,
  "Wine glass": 1.5,
  Mug: 2,
  "Jug": 16,
};
const SPIRIT = new Set(["liquors", "liqueurs", "wines"]);
const isLiquid = (pour: PlannedPour) => !PORTION_CATEGORIES.has(pour.category) && pour.category !== "ice";

/**
 * Lays the pours out to fill the glass the reader named. The spirit keeps a standard
 * share and the juices and mixers take the rest, so the ratios suit the glass.
 */
function fillGlass(pours: PlannedPour[], glass: string): PlannedPour[] | null {
  const target = GLASS_OZ[glass];
  if (!target) return null;
  const liquids = pours.filter(isLiquid);
  const spirits = liquids.filter((pour) => SPIRIT.has(pour.category));
  const fillers = liquids.filter((pour) => !SPIRIT.has(pour.category));
  if (!fillers.length) return null;
  const spiritSum = spirits.reduce((sum, pour) => sum + pour.amount, 0);
  const fillerSum = fillers.reduce((sum, pour) => sum + pour.amount, 0);
  if (fillerSum <= 0) return null;

  const spiritBudget =
    spirits.length > 0 ? Math.min(SPIRIT_SHARE[glass] ?? 2, target - fillers.length * 0.5) : 0;
  const fillerBudget = target - spiritBudget;
  const share = (pour: PlannedPour, sum: number, budget: number) =>
    Math.max(0.5, Math.round((pour.amount / sum) * budget * 2) / 2);

  const next = pours.map((pour) => {
    if (!isLiquid(pour)) return { ...pour };
    if (SPIRIT.has(pour.category)) {
      return { ...pour, amount: spiritSum > 0 ? share(pour, spiritSum, spiritBudget) : pour.amount };
    }
    return { ...pour, amount: share(pour, fillerSum, fillerBudget) };
  });
  // Half ounces cannot always reach the line exactly, so the last half goes on the biggest filler.
  const laid = next.filter(isLiquid);
  const diff = Math.round((target - laid.reduce((sum, pour) => sum + pour.amount, 0)) * 2) / 2;
  if (diff !== 0) {
    const biggest = laid.filter((pour) => !SPIRIT.has(pour.category)).sort((a, b) => b.amount - a.amount)[0];
    if (biggest) {
      const at = next.indexOf(biggest);
      next[at] = { ...biggest, amount: Math.max(0.5, biggest.amount + diff) };
    }
  }
  return next;
}

const roundOz = (value: number) => Math.round(value * 100) / 100;

/**
 * Fits the liquid pours into a glass at targetOz, keeping their ratio.
 * The amounts use five-hundredths of an ounce, so even a small glass with many
 * ingredients can hold every pour. The biggest pours take the last difference.
 */
function fitLiquidsToTarget(pours: PlannedPour[], targetOz: number): PlannedPour[] {
  const liquids = pours.filter(isLiquid);
  const total = liquids.reduce((sum, pour) => sum + pour.amount, 0);
  if (total <= 0 || targetOz <= 0) return pours.map((pour) => ({ ...pour }));
  // Five-hundredths is fine enough for a small glass with many pours.
  // If even that cannot fit, use hundredths.
  const unit = liquids.length * 0.05 <= targetOz ? 0.05 : 0.01;
  const factor = targetOz / total;
  const next = pours.map((pour) => {
    if (!isLiquid(pour)) return { ...pour };
    const scaled = Math.round((pour.amount * factor) / unit) * unit;
    return { ...pour, amount: Math.max(unit, roundOz(scaled)) };
  });
  // Rounding can leave the total a little over or under the glass size.
  // Take the difference from the biggest pours, or give it to the biggest pour.
  const laid = next.filter(isLiquid);
  const diff = roundOz(targetOz - laid.reduce((sum, pour) => sum + pour.amount, 0));
  if (diff > 0) {
    const biggest = laid.slice().sort((a, b) => b.amount - a.amount)[0];
    if (biggest) next[next.indexOf(biggest)] = { ...biggest, amount: roundOz(biggest.amount + diff) };
  } else if (diff < 0) {
    let need = -diff;
    const order = laid.slice().sort((a, b) => b.amount - a.amount);
    for (const pour of order) {
      if (need <= 0.0001) break;
      const room = roundOz(pour.amount - unit);
      if (room <= 0) continue;
      const take = Math.min(room, need);
      next[next.indexOf(pour)] = { ...pour, amount: roundOz(pour.amount - take) };
      need = roundOz(need - take);
    }
  }
  return next;
}

/** Shrinks the liquid pours so they fit a smaller glass, in five-hundredths of an ounce. */
export function fitPours(pours: PlannedPour[], targetOz: number): PlannedPour[] {
  const total = pours.filter(isLiquid).reduce((sum, pour) => sum + pour.amount, 0);
  if (total <= targetOz || total <= 0) return pours.map((pour) => ({ ...pour }));
  return fitLiquidsToTarget(pours, targetOz);
}

/**
 * Scales every liquid pour to a target glass size, up or down, keeping the ratio.
 * The result never goes over the glass size.
 */
export function scalePoursToTarget(pours: PlannedPour[], targetOz: number): PlannedPour[] {
  return fitLiquidsToTarget(pours, targetOz);
}

// A plain word for an ingredient the bar list holds under a longer name.
// The assistant reads the same aliases, so one name means one bar item.
export const BAR_ALIASES: Record<string, string> = {
  lime: "lime-juice",
  limes: "lime-juice",
  lemon: "lemon-juice",
  lemons: "lemon-juice",
  orange: "orange-juice",
  oranges: "orange-juice",
  grapefruit: "grapefruit-juice",
  pineapple: "pineapple-juice",
  cranberry: "cranberry-juice",
  apple: "apple-juice",
  apples: "apple-juice",
  tomato: "tomato-juice",
  cherry: "cherry-juice",
  cherries: "cherry-juice",
  peach: "peach-juice",
  peaches: "peach-juice",
  pear: "pear-juice",
  pomegranate: "pomegranate-juice",
  watermelon: "watermelon-juice",
  yuzu: "yuzu-juice",
  strawberry: "strawberry",
  strawberries: "strawberry",
  mint: "mint",
  basil: "basil",
  ice: "cubed-ice",
  soda: "club-soda",
  tonic: "tonic-water",
  coke: "cola",
  ginger: "ginger-ale",
  prosecco: "sparkling-wine",
  champagne: "sparkling-wine",
  vermouth: "dry-vermouth",
  whisky: "scotch-whisky",
};

type Token = { word: string; at: number; end: number };

function tokensOf(text: string): Token[] {
  const tokens: Token[] = [];
  for (const match of text.matchAll(/[a-z0-9]+/g)) {
    tokens.push({ word: match[0], at: match.index ?? 0, end: (match.index ?? 0) + match[0].length });
  }
  return tokens;
}

/** "liqueurs" reads as "liqueur", so a plural still finds the bar name. */
function singular(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

/**
 * Lowercase words only, with accents and punctuation turned into spaces.
 * The bar keys use the same form, so "Bénédictine" and "benedictine" are one name.
 */
function clean(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Longest phrase first, so "lime juice" wins over "lime". */
function phraseIndex(catalogue: readonly CatalogueItem[]): Map<string, CatalogueItem> {
  const index = new Map<string, CatalogueItem>();
  for (const item of catalogue) index.set(clean(item.label), item);
  for (const [word, id] of Object.entries(BAR_ALIASES)) {
    const item = catalogue.find((entry) => entry.id === id);
    const name = clean(word);
    if (item && !index.has(name)) index.set(name, item);
  }
  return index;
}

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

function nameFor(pours: PlannedPour[]): string {
  const spirit = pours.find((pour) => pour.category === "liquors" || pour.category === "liqueurs");
  const isCitrus = (label: string) => /lime|lemon|grapefruit|yuzu/i.test(label);
  const fruity = pours.filter((pour) => pour.category === "juices" || pour.category === "other");
  // The fruit that gives the drink its name is the first one that is not just a squeeze of citrus.
  const fruit = fruity.find((pour) => !isCitrus(pour.label)) ?? fruity[0];
  const citrus = pours.some((pour) => isCitrus(pour.label));
  const style = citrus ? "Sour" : pours.some((pour) => pour.category === "mixers") ? "Cooler" : "Cocktail";
  const short = (label: string) => label.replace(/\s*juice$/i, "");
  const head = [spirit ? short(spirit.label) : "", fruit ? short(fruit.label) : ""].filter(Boolean);
  return head.length ? `${head.join(" ")} ${style}` : "Your Custom Mix";
}

/**
 * Plans a drink from what someone says they have.
 * Known bar names are read first, then any other food word is taken as a pour.
 * Returns null when the sentence holds no ingredient at all.
 */
export function planDrink(request: string, catalogue: readonly CatalogueItem[]): PlannedDrink | null {
  const text = clean(request);
  if (!text) return null;

  const index = phraseIndex(catalogue);
  const tokens = tokensOf(text);
  const pours: PlannedPour[] = [];
  const seen = new Set<string>();

  const add = (pour: PlannedPour) => {
    if (seen.has(pour.id)) return;
    seen.add(pour.id);
    pours.push(pour);
  };

  let guessed = 0;
  for (let at = 0; at < tokens.length; ) {
    let matched: CatalogueItem | undefined;
    let width = 0;
    // Try the longest phrase first, then shorter ones.
    for (let size = Math.min(4, tokens.length - at); size >= 1; size -= 1) {
      const phrase = tokens.slice(at, at + size).map((token) => token.word).join(" ");
      // A plural still finds the bar's singular name, as in "orange liqueurs".
      const item = index.get(phrase) ?? index.get(tokens.slice(at, at + size).map((token) => singular(token.word)).join(" "));
      if (item) {
        matched = item;
        width = size;
        break;
      }
    }
    if (matched) {
      const prev1 = at > 0 ? tokens[at - 1]!.word : "";
      const prev2 = at > 1 ? tokens[at - 2]!.word : "";
      const modifier = prev1 === "of" || prev1 === "on" ? prev2 : prev1;
      const baseAmount = AMOUNT_BY_CATEGORY[matched.category] ?? GUESSED_AMOUNT;
      const isLiquidItem = !PORTION_CATEGORIES.has(matched.category) && matched.category !== "ice";
      let amount = baseAmount;
      if (isLiquidItem) {
        if (LIGHT_MODIFIER.has(modifier)) {
          amount = Math.max(0.5, Math.round(baseAmount * 0.25 * 2) / 2);
        } else if (HEAVY_MODIFIER.has(modifier)) {
          amount = Math.round(baseAmount * 2.5 * 2) / 2;
        }
      }
      add({
        id: matched.id,
        label: matched.label,
        color: matched.color,
        category: matched.category,
        amount,
        known: true,
      });
      at += width;
      continue;
    }
    const word = tokens[at]!.word;
    if (word.length >= 3 && !FILLER.has(word) && !/^\d+$/.test(word)) {
      add({
        id: `guessed-${word}`,
        label: capitalize(word),
        color: GUESSED_COLORS[guessed % GUESSED_COLORS.length]!,
        category: "other",
        amount: GUESSED_AMOUNT,
        known: false,
      });
      guessed += 1;
    }
    at += 1;
  }

  // Never pour more than the glass holds; a garnish still fits.
  const fitted: PlannedPour[] = [];
  let total = 0;
  for (const pour of pours) {
    const volume = PORTION_CATEGORIES.has(pour.category) || pour.category === "ice" ? 0 : pour.amount;
    if (total + volume > CAPACITY) continue;
    fitted.push(pour);
    total += volume;
  }
  if (fitted.length === 0) return null;

  // "In a rocks glass" sets the glass and fills it to its standard size.
  const wanted = askedGlass(text);
  const laid = wanted ? fillGlass(fitted, wanted) : null;
  const finalPours = laid ?? fitted;
  const method: PlannedDrink["method"] = methodFor(finalPours);
  const finalTotal = totalOzOf(finalPours);
  const glass = laid ? wanted! : glassFor(finalTotal);

  return {
    name: nameFor(finalPours),
    pours: finalPours,
    totalOz: Math.round(finalTotal * 10) / 10,
    method,
    glass,
    steps: stepsFor(finalPours, method, glass),
  };
}
