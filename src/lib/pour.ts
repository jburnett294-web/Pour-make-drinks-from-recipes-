import { JUICE_IDS, SEASONAL_PERIODS, type Ingredient, type Recipe, type SeasonalPeriod } from "./recipes";

export const SUBSCRIPTION_PRICE = "$3.99";
export const SINGLE_RECIPE_PRICE = "$0.99";
/** The maker's share of one sale: a quarter out of every 99-cent sale. */
export const CREATOR_CUT_USD = 0.25;
/** What the maker earns from a number of sales, in whole cents. */
export const creatorEarnings = (sales: number) => Math.round(sales * CREATOR_CUT_USD * 100) / 100;
export const MAX_SERVINGS = 12;
/** Share of the glass height a complete drink fills. */
const FULL_GLASS = 88;

export type Access = { unlocked: boolean; owned: string[] };

/** The seasonal window a date falls in, or null when the calendar has a gap. */
export function seasonalPeriodAt(date: Date): SeasonalPeriod | null {
  const key = (date.getMonth() + 1) * 100 + date.getDate();
  for (const period of SEASONAL_PERIODS) {
    const start = period.start[0] * 100 + period.start[1];
    const end = period.end[0] * 100 + period.end[1];
    const inWindow = start <= end ? key >= start && key <= end : key >= start || key <= end;
    if (inWindow) return period;
  }
  return null;
}

/**
 * Community and seasonal drinks need Pour Plus, whatever their price or alcohol level.
 * The Seasonal filter, the lock and the drink tap read this one rule.
 */
export function needsSubscription(recipe: Recipe): boolean {
  return recipe.cat === "comm" || Boolean(recipe.seasonal);
}

/** Community and seasonal recipes need the subscription; alcoholic ones need it or a one-off purchase. */
export function isLocked(recipe: Recipe, access: Access): boolean {
  if (access.unlocked) return false;
  if (needsSubscription(recipe)) return true;
  if (isAlcoholic(recipe) && !access.owned.includes(recipe.id)) return true;
  return !recipe.free && !recipe.na && !access.owned.includes(recipe.id);
}

/** What a drink is made of, read off the words in its own ingredient list. */
export type DrinkCharacter = "healthy" | "sweet" | "boozy";

// Whole words only: "ginger" must not read as gin, nor "rum" as part of "drumstick".
const BOOZY_WORDS = new RegExp(
  "\\b(?:" + [
    "vodka", "gin", "tequila", "rum", "brandy", "cachaca", "cognac", "whisk(?:y|ey)", "bourbon",
    "rye", "scotch", "mezcal", "sake", "soju", "absinthe", "vermouth", "prosecco", "champagne",
    "cava", "wine", "sherry", "port", "beer", "cider", "lager", "ales?", "liqueur", "triple sec",
    "curacao", "cointreau", "amaretto", "kahlua", "baileys", "schnapps", "aperol", "campari",
    "chartreuse", "chambord", "midori", "pisco", "aquavit", "sambuca", "galliano",
  ].join("|") + ")\\b",
  "i",
);
// Sweet is a drink built on sugar: a syrup, honey, or a dessert ingredient.
// Fruit alone is not sweet here, or every juice would land in the sweet category.
const SWEET_WORDS = /syrup|grenadine|honey|sugar|agave|cola|lemonade|soda|root beer|nectar|liqueur|amaretto|sweet|jam|preserve|caramel|vanilla|maple|molasses|condensed milk|heavy cream|coconut cream|half-and-half|cream|date|banana|lychee|coconut milk|oat milk|chocolate|cocoa|marshmallow|toffee/i;
const RICH_SWEET_WORDS = /\b(?:cola|heavy cream|coconut cream|half-and-half|condensed milk|cream soda|root beer|orange soda|grape soda|cherry soda|cherry cola|citrus soda|lemon-lime soda|spiced cherry soda)\b/i;
const LIGHT_WORDS = /juice|water|tonic|sparkling|soda|ginger ale|tea|coffee|kombucha|lemonade|smoothie|cordial|infusion|press|fizz|milk|lassi|yogurt|yoghurt|buttermilk|nectar/i;

// "Ginger ale" is a soft drink, so it is read out before the boozy words look at "ale".
// Soft drinks whose names hold a wine or spirit word: they are read before the boozy check.
const SOFT_DRINKS = /ginger ale|ginger beer|root beer|apple cider|maraschino cherry|maraschino/gi;

const wordsOf = (ingredients: Array<{ n: string }>) =>
  ingredients.map((item) => item.n).join(" ").replace(SOFT_DRINKS, "soft drink");

export function characterOf(ingredients: Array<{ n: string }>): Record<DrinkCharacter, boolean> {
  const words = wordsOf(ingredients);
  const boozy = BOOZY_WORDS.test(words);
  const sweet = SWEET_WORDS.test(words);
  // A drink is one thing: what reads healthy never also reads sweet or boozy.
  const light = LIGHT_WORDS.test(words);
  const healthy = !boozy && !RICH_SWEET_WORDS.test(words) && light;
  return { healthy, sweet: sweet && !healthy, boozy };
}

export { glassFor } from "./drink-rules";

/**
 * The marks a drink shows. A saved mix keeps the marks its maker set; every other
 * drink is read off its own ingredients.
 */
export function characterOfRecipe(recipe: Recipe): Record<DrinkCharacter, boolean> {
  return recipe.character ?? characterOf(recipe.ing);
}

/**
 * The one rule for an alcoholic drink: its ingredients name a spirit, and it is
 * not marked non-alcoholic. The Boozy filter, the Alcoholic filter and the lock
 * all read this, so a drink can never sit in Boozy and still open as soft.
 */
export function isAlcoholic(recipe: Recipe): boolean {
  return !recipe.na && characterOfRecipe(recipe).boozy;
}

/** True when the recipe belongs to the seasonal window that is open on this date. */
export function isSeasonalVisible(recipe: Recipe, now: Date): boolean {
  const period = seasonalPeriodAt(now);
  return Boolean(period && recipe.seasonal === period.id);
}

export function matchesFilter(recipe: Recipe, filter: string, now: Date = new Date()): boolean {
  if (filter === "alc") return isAlcoholic(recipe);
  // The free juices are their own category, like the sodas, so they do not fill Healthy.
  if (filter === "healthy") return !JUICE_IDS.has(recipe.id) && characterOfRecipe(recipe).healthy;
  if (filter === "boozy") return isAlcoholic(recipe);
  if (filter === "sweet") return characterOfRecipe(recipe).sweet && !matchesFilter(recipe, "sodas");
  if (filter === "sodas") {
    const words = wordsOf(recipe.ing);
    const rawNames = recipe.ing.map((item) => item.n).join(" ");
    return !BOOZY_WORDS.test(words) && /\b(?:soda|cola|root beer|ginger ale|ginger beer|tonic|seltzer|sparkling)\b/i.test(rawNames);
  }
  if (filter === "juices") {
    const words = wordsOf(recipe.ing);
    return !BOOZY_WORDS.test(words) && /\bjuice\b/i.test(words);
  }
  if (filter === "seasonal") return isSeasonalVisible(recipe, now);
  if (filter === "comm") return recipe.cat === filter;
  return true;
}

export function formatQty(ingredient: Ingredient, servings: number, oz: boolean): string {
  const amount = ingredient.a * servings;
  if (ingredient.u === "ml") {
    if (!oz) return `${amount} mL`;
    // A real amount never reads "0 oz": the smallest shown is a quarter ounce.
    const quarters = Math.round((amount / 29.5735) * 4);
    return `${(amount > 0 && quarters === 0 ? 1 : quarters) / 4} oz`;
  }
  return `${amount} ${ingredient.u}`;
}

/** How much of the glass one liquid ingredient fills, in percent of glass height. */
export function fillPercent(recipe: Recipe, index: number): number {
  const ingredient = recipe.ing[index];
  if (!ingredient) return 0;
  const fillAmount = (item: Ingredient) => item.u === "ml" ? item.a : item.fillMl ?? 0;
  const total = recipe.ing.reduce((sum, item) => sum + fillAmount(item), 0);
  return total > 0 ? (fillAmount(ingredient) / total) * FULL_GLASS : 0;
}

/**
 * The colour of an ingredient's liquid.
 * A recipe that gives its own colour keeps it; otherwise the name picks a drink
 * colour, so a juice never pours clear.
 */
export function liquidColor(name: string, given?: string): string {
  if (given) return given;
  const lower = name.toLowerCase();
  const palette: [RegExp, string][] = [
    [/sparkling|soda|tonic|club|water/, "#DCEFF7"],
    [/lime|lemon|sour|citrus/, "#E1EDA0"],
    [/orange|tangerine|mandarin|apricot/, "#F2B45F"],
    [/grapefruit/, "#EFA891"],
    [/pineapple|mango|passion|peach/, "#F3D06B"],
    [/cranberry|pomegranate|cherry|berry/, "#C6485A"],
    [/tomato|strawberry|raspberry|watermelon/, "#D8594A"],
    [/cucumber|celery|basil|mint/, "#DCEAC0"],
    [/coffee|espresso|cola/, "#7B5337"],
    [/milk|cream|coconut|yoghurt|yogurt/, "#F2EDDF"],
    [/ginger|honey|syrup|caramel|maple/, "#E6CE99"],
    [/grape|wine|prosecco|rosé|rose/, "#D699A5"],
    [/blue|curacao/, "#A9D6EA"],
  ];
  for (const [test, color] of palette) if (test.test(lower)) return color;
  return "#E8D9B8";
}

export function statusText(recipe: Recipe, addedCount: number, stepsDone: number): string {
  // Counts stop at zero, so a step or an ingredient added twice never shows a minus.
  const left = Math.max(0, recipe.ing.length - addedCount);
  const stepsLeft = Math.max(0, recipe.steps.length - stepsDone);
  if (left === 0 && stepsLeft === 0) return `Ready to serve. Enjoy your ${recipe.name}.`;
  if (left > 0) return `${left} ingredient${left > 1 ? "s" : ""} left to add`;
  return `All ingredients in. ${stepsLeft} step${stepsLeft > 1 ? "s" : ""} to go`;
}
