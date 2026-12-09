import { glassFor } from "./pour";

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

/** How much of each kind of ingredient one drink takes. */
const AMOUNT: Record<string, number> = {
  liquors: 1.5,
  liqueurs: 0.5,
  wines: 1,
  juices: 2,
  mixers: 3,
  syrups: 0.5,
  other: 1,
  bitters: 2,
  seasonings: 1,
  garnishes: 1,
  ice: 1,
};
/** These add flavour, not volume, so they never fill the glass. */
const PORTION = new Set(["bitters", "seasonings", "garnishes", "ice"]);
const CAPACITY = 18;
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
    "frozen ripe cold warm good great nice"
  ).split(" "),
);

// A plain word for an ingredient the bar list holds under a longer name.
const ALIAS: Record<string, string> = {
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

/** Lowercase words only, with punctuation turned into spaces. */
function clean(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}

/** Longest phrase first, so "lime juice" wins over "lime". */
function phraseIndex(catalogue: readonly CatalogueItem[]): Map<string, CatalogueItem> {
  const index = new Map<string, CatalogueItem>();
  for (const item of catalogue) index.set(item.label.toLowerCase().replace(/\s+/g, " "), item);
  for (const [word, id] of Object.entries(ALIAS)) {
    const item = catalogue.find((entry) => entry.id === id);
    if (item && !index.has(word)) index.set(word, item);
  }
  return index;
}

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

function amounts(pours: PlannedPour[]): string {
  return pours
    .map((pour) =>
      PORTION.has(pour.category) && pour.category !== "ice"
        ? pour.label
        : `${pour.amount} oz ${pour.label.toLowerCase()}`,
    )
    .join(", ");
}

function listOf(labels: string[]): string {
  if (labels.length === 0) return "";
  if (labels.length === 1) return labels[0]!;
  return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}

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

function stepsFor(pours: PlannedDrink["pours"], method: PlannedDrink["method"], glass: string): string[] {
  const liquids = pours.filter((pour) => !PORTION.has(pour.category));
  const garnish = pours.filter((pour) => pour.category === "garnishes").map((pour) => pour.label.toLowerCase());
  const mixer = pours.find((pour) => pour.category === "mixers");
  const verb = method === "shake" ? "Shake" : "Stir";
  const vessel = method === "shake" ? "shaker" : "mixing glass";
  const rest = mixer ? `Strain into a ${glass.toLowerCase()}, then top with ${mixer.label.toLowerCase()}.` : `Strain into a ${glass.toLowerCase()}.`;
  return [
    `Add ${amounts(liquids)} to a ${vessel}.`,
    `${verb} with ice for ${method === "shake" ? 10 : 15} seconds.`,
    rest,
    garnish.length ? `Garnish with ${listOf(garnish)}.` : "Serve at once.",
  ];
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
      add({
        id: matched.id,
        label: matched.label,
        color: matched.color,
        category: matched.category,
        amount: AMOUNT[matched.category] ?? GUESSED_AMOUNT,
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
    const volume = PORTION.has(pour.category) ? 0 : pour.amount;
    if (total + volume > CAPACITY) continue;
    fitted.push(pour);
    total += volume;
  }
  if (fitted.length === 0) return null;

  const method: PlannedDrink["method"] = fitted.some(
    (pour) => pour.category === "juices" || pour.category === "mixers" || pour.category === "other",
  )
    ? "shake"
    : "stir";
  const glass = glassFor(total);

  return {
    name: nameFor(fitted),
    pours: fitted,
    totalOz: Math.round(total * 10) / 10,
    method,
    glass,
    steps: stepsFor(fitted, method, glass),
  };
}
