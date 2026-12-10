import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Hand, Plus } from "lucide-react";

import {
  type Access,
  MAX_SERVINGS,
  SINGLE_RECIPE_PRICE,
  SUBSCRIPTION_PRICE,
  fillPercent,
  formatQty,
  glassFor,
  isLocked,
  liquidColor,
  characterOf,
  characterOfRecipe,
  isSeasonalVisible,
  matchesFilter,
  needsSubscription,
  seasonalPeriodAt,
  statusText,
} from "@/lib/pour";
import { planDrink } from "@/lib/drink-builder";
import { DrinkRequest } from "@/components/pour/DrinkRequest";
import { suggestFor } from "@/lib/spellcheck";
import { showsPlayground } from "@/lib/pour-view";
import {
  CARBONATED,
  DIRTY_SODA_IDS,
  FREE_DRINK_IDS,
  GARNISHES,
  JUICE_IDS,
  RECIPES,
  type Recipe,
} from "@/lib/recipes";

// "paid" hides the chip from the book row; "locked" keeps it and asks for Pour Plus.
type FilterOption = { id: string; label: string; paid: boolean; locked?: boolean; builtin?: boolean };
type CustomCategory = { id: string; label: string; members: string[] };

// Recipes, the drinks screens, and any category you have added for yourself.
const FILTERS: FilterOption[] = [
  { id: "all", label: "All drinks", paid: false, builtin: true },
  { id: "healthy", label: "Healthy", paid: false, builtin: true },
  { id: "sweet", label: "Sweet", paid: false, builtin: true },
  { id: "sodas", label: "Sodas", paid: false, builtin: true },
  { id: "juices", label: "Juices", paid: false, builtin: true },
  // A locked category needs Pour Plus, but it stays in the book's category row.
  { id: "boozy", label: "Boozy", paid: false, locked: true, builtin: true },
  { id: "seasonal", label: "Seasonal", paid: false, locked: true, builtin: true },
  { id: "alc", label: "Alcoholic", paid: true, builtin: true },
  { id: "comm", label: "Community", paid: true, builtin: true },
];
// These are screens and the built-in drink categories, so they cannot be taken away.
const LOCKED_FILTERS = new Set(["all", "comm", "healthy", "sweet", "boozy", "sodas", "juices", "seasonal"]);
// The sodas and the juices come with the free version, so they cannot be removed.
const DEFAULT_RECIPE_IDS = FREE_DRINK_IDS;
/** The drinks that come with Pour: the free book and each seasonal window. None can be removed. */
const KEPT_RECIPE_IDS = new Set([
  ...Array.from(DEFAULT_RECIPE_IDS),
  ...RECIPES.filter((recipe) => Boolean(recipe.seasonal)).map((recipe) => recipe.id),
]);
const BOOK_EMPTY_CATEGORIES = new Set(["all", "healthy", "sweet", "boozy", "sodas", "juices"]);

const DEFAULT_RECIPE = RECIPES[0] as Recipe;
const CUSTOM_INGREDIENTS = [
  { id: "vodka", label: "Vodka", color: "#D4EEF5", category: "liquors" },
  { id: "gin", label: "Gin", color: "#C5E6D0", category: "liquors" },
  { id: "tequila", label: "Tequila", color: "#E6E8C5", category: "liquors" },
  { id: "rum", label: "White rum", color: "#F1E4C8", category: "liquors" },
  { id: "brandy", label: "Brandy", color: "#A95E36", category: "liquors" },
  { id: "cachaca", label: "Cachaca", color: "#D9D4A0", category: "liquors" },
  { id: "cognac", label: "Cognac", color: "#A95E36", category: "liquors" },
  { id: "dark-rum", label: "Dark rum", color: "#75452D", category: "liquors" },
  { id: "irish-whiskey", label: "Irish whiskey", color: "#C28A47", category: "liquors" },
  { id: "mezcal", label: "Mezcal", color: "#B3A57A", category: "liquors" },
  { id: "overproof-rum", label: "Overproof rum", color: "#D89445", category: "liquors" },
  { id: "pisco", label: "Pisco", color: "#E5D9B5", category: "liquors" },
  { id: "reposado-tequila", label: "Tequila reposado", color: "#D6A84A", category: "liquors" },
  { id: "anejo-tequila", label: "Tequila anejo", color: "#B87638", category: "liquors" },
  { id: "rye-whiskey", label: "Rye whiskey", color: "#A85E32", category: "liquors" },
  { id: "scotch-whisky", label: "Scotch whisky", color: "#B77835", category: "liquors" },
  { id: "flavored-vodka", label: "Flavored vodka", color: "#D4EEF5", category: "liquors" },
  { id: "bourbon", label: "Bourbon", color: "#B96A3B", category: "liquors" },
  { id: "triple-sec", label: "Triple sec", color: "#E0A82E", category: "liqueurs" },
  { id: "orange-liqueur", label: "Orange liqueur", color: "#E89136", category: "liqueurs" },
  { id: "coffee-liqueur", label: "Coffee liqueur", color: "#684331", category: "liqueurs" },
  { id: "amaretto", label: "Amaretto", color: "#9B5B3B", category: "liqueurs" },
  { id: "elderflower", label: "Elderflower liqueur", color: "#D8D7A3", category: "liqueurs" },
  { id: "aperol", label: "Aperol", color: "#E97531", category: "liqueurs" },
  { id: "benedictine", label: "Bénédictine", color: "#C88A32", category: "liqueurs" },
  { id: "campari", label: "Campari", color: "#CE2E3B", category: "liqueurs" },
  { id: "cherry-heering", label: "Cherry Heering", color: "#7F1D3A", category: "liqueurs" },
  { id: "creme-cacao-dark", label: "Crème de cacao (dark)", color: "#5B3A2E", category: "liqueurs" },
  { id: "creme-cacao-white", label: "Crème de cacao (white)", color: "#D8C7A3", category: "liqueurs" },
  { id: "creme-cassis", label: "Crème de cassis", color: "#45304D", category: "liqueurs" },
  { id: "creme-menthe", label: "Crème de menthe", color: "#4BA878", category: "liqueurs" },
  { id: "creme-violette", label: "Crème de violette", color: "#9273B8", category: "liqueurs" },
  { id: "green-chartreuse", label: "Green Chartreuse", color: "#B3C84F", category: "liqueurs" },
  { id: "limoncello", label: "Limoncello", color: "#E7D44A", category: "liqueurs" },
  { id: "maraschino", label: "Maraschino liqueur", color: "#D04759", category: "liqueurs" },
  { id: "peach-schnapps", label: "Peach schnapps", color: "#F1A56B", category: "liqueurs" },
  { id: "raspberry-liqueur", label: "Raspberry liqueur", color: "#A82F62", category: "liqueurs" },
  { id: "blue-curacao", label: "Blue curacao", color: "#3C8DCE", category: "liqueurs" },
  { id: "cointreau", label: "Cointreau", color: "#E99B39", category: "liqueurs" },
  { id: "dry-curacao", label: "Dry curacao", color: "#D88434", category: "liqueurs" },
  { id: "drambuie", label: "Drambuie", color: "#B98332", category: "liqueurs" },
  { id: "frangelico", label: "Frangelico", color: "#9A613A", category: "liqueurs" },
  { id: "grand-marnier", label: "Grand Marnier", color: "#BC5429", category: "liqueurs" },
  { id: "kahlua", label: "Kahlúa", color: "#633B2C", category: "liqueurs" },
  { id: "midori", label: "Midori", color: "#64A83C", category: "liqueurs" },
  { id: "orange-curacao", label: "Orange curacao", color: "#E89136", category: "liqueurs" },
  { id: "sambuca", label: "Sambuca", color: "#E9E6D6", category: "liqueurs" },
  { id: "st-germain", label: "St-Germain", color: "#D7C890", category: "liqueurs" },
  { id: "lime-juice", label: "Lime juice", color: "#B7D97A", category: "juices" },
  { id: "lemon-juice", label: "Lemon juice", color: "#F6E36B", category: "juices" },
  { id: "orange-juice", label: "Orange juice", color: "#F2A33A", category: "juices" },
  { id: "pineapple-juice", label: "Pineapple juice", color: "#F4D35E", category: "juices" },
  { id: "cranberry-juice", label: "Cranberry juice", color: "#B92E4A", category: "juices" },
  { id: "grapefruit-juice", label: "Grapefruit juice", color: "#F28C83", category: "juices" },
  { id: "apple-juice", label: "Apple juice", color: "#CFE27D", category: "juices" },
  { id: "tomato-juice", label: "Tomato juice", color: "#D85C48", category: "juices" },
  { id: "egg-white", label: "Egg white", color: "#F4F0DC", category: "other" },
  { id: "heavy-cream", label: "Heavy cream", color: "#F3E7C9", category: "other" },
  { id: "coconut-cream", label: "Coconut cream", color: "#EFE5C9", category: "other" },
  { id: "cold-brew", label: "Cold brew coffee", color: "#704331", category: "other" },
  { id: "espresso", label: "Espresso", color: "#513629", category: "other" },
  { id: "tea", label: "Brewed tea", color: "#B9823B", category: "other" },
  { id: "water", label: "Water", color: "#C5EAF1", category: "other" },
  { id: "cherry-juice", label: "Cherry juice", color: "#9D2441", category: "juices" },
  { id: "coconut-water", label: "Coconut water", color: "#E8E3C9", category: "juices" },
  { id: "passion-fruit-juice", label: "Passion fruit juice", color: "#ECA82C", category: "juices" },
  { id: "peach-juice", label: "Peach juice", color: "#F3AC82", category: "juices" },
  { id: "pear-juice", label: "Pear juice", color: "#C9D77D", category: "juices" },
  { id: "pomegranate-juice", label: "Pomegranate juice", color: "#A92743", category: "juices" },
  { id: "watermelon-juice", label: "Watermelon juice", color: "#E95765", category: "juices" },
  { id: "white-grapefruit-juice", label: "White grapefruit juice", color: "#F2B09B", category: "juices" },
  { id: "yuzu-juice", label: "Yuzu juice", color: "#D6D445", category: "juices" },
  { id: "club-soda", label: "Club soda", color: "#BCE5EF", category: "mixers" },
  { id: "cola", label: "Cola", color: "#704331", category: "mixers" },
  { id: "ginger-ale", label: "Ginger ale", color: "#D7B36A", category: "mixers" },
  { id: "ginger-beer", label: "Ginger beer", color: "#C98E3B", category: "mixers" },
  { id: "lemon-lime-soda", label: "Lemon-lime soda", color: "#D8E98A", category: "mixers" },
  { id: "sparkling-water", label: "Sparkling water", color: "#C8EAF1", category: "mixers" },
  { id: "soda-water", label: "Soda water", color: "#CFE9F2", category: "mixers" },
  { id: "tonic-water", label: "Tonic water", color: "#E8E5C9", category: "mixers" },
  { id: "dry-vermouth", label: "Dry vermouth", color: "#D7D2A5", category: "wines" },
  { id: "lillet-blanc", label: "Lillet Blanc", color: "#E6D9A7", category: "wines" },
  { id: "port", label: "Port", color: "#722C42", category: "wines" },
  { id: "sherry", label: "Sherry", color: "#B2763D", category: "wines" },
  { id: "sparkling-wine", label: "Sparkling wine", color: "#E6DCA8", category: "wines" },
  { id: "sweet-vermouth", label: "Sweet vermouth", color: "#8E3D43", category: "wines" },
  { id: "creme-banana", label: "Creme de banana", color: "#D9BE67", category: "liqueurs" },
  { id: "creme-mure", label: "Creme de mure", color: "#63344D", category: "liqueurs" },
  { id: "galliano", label: "Galliano", color: "#D8B739", category: "liqueurs" },
  { id: "licor-43", label: "Licor 43", color: "#DDAE43", category: "liqueurs" },
  { id: "pama", label: "Pomegranate liqueur", color: "#A92743", category: "liqueurs" },
  { id: "pimento-dram", label: "Pimento dram", color: "#A56535", category: "liqueurs" },
  { id: "simple-syrup", label: "Simple syrup", color: "#E9D7A5", category: "syrups" },
  { id: "agave-syrup", label: "Agave syrup", color: "#C8A456", category: "syrups" },
  { id: "demerara-syrup", label: "Demerara syrup", color: "#A86E36", category: "syrups" },
  { id: "grenadine", label: "Grenadine", color: "#C8203A", category: "syrups" },
  { id: "honey-syrup", label: "Honey syrup", color: "#E0AE35", category: "syrups" },
  { id: "maple-syrup", label: "Maple syrup", color: "#A7612D", category: "syrups" },
  { id: "orgeat", label: "Orgeat", color: "#E6D5B5", category: "syrups" },
  { id: "passion-fruit-syrup", label: "Passion fruit syrup", color: "#E99A2E", category: "syrups" },
  { id: "vanilla-syrup", label: "Vanilla syrup", color: "#D9C497", category: "syrups" },
  { id: "aromatic-bitters", label: "Aromatic bitters", color: "#7A3929", category: "bitters" },
  { id: "chocolate-bitters", label: "Chocolate bitters", color: "#594034", category: "bitters" },
  { id: "grapefruit-bitters", label: "Grapefruit bitters", color: "#D78B68", category: "bitters" },
  { id: "orange-bitters", label: "Orange bitters", color: "#C9782F", category: "bitters" },
  // Herbs sit with the garnishes: one group on the list, not two.
  { id: "basil", label: "Basil leaves", color: "#448D53", category: "garnishes" },
  { id: "mint", label: "Mint leaves", color: "#42A86B", category: "garnishes" },
  { id: "rosemary", label: "Rosemary sprig", color: "#52774D", category: "garnishes" },
  { id: "thyme", label: "Thyme sprig", color: "#809553", category: "garnishes" },
  { id: "blackberries", label: "Blackberries", color: "#63344D", category: "garnishes" },
  { id: "cocktail-cherry", label: "Cocktail cherry", color: "#BA263D", category: "garnishes" },
  { id: "cucumber-ribbon", label: "Cucumber ribbon", color: "#87B95B", category: "garnishes" },
  { id: "lemon-wheel", label: "Lemon wheel", color: "#F3D84F", category: "garnishes" },
  { id: "lime-wedge", label: "Lime wedge", color: "#9EC95B", category: "garnishes" },
  { id: "olives", label: "Olives", color: "#718546", category: "garnishes" },
  { id: "orange-peel", label: "Orange peel", color: "#E88B32", category: "garnishes" },
  { id: "pineapple-wedge", label: "Pineapple wedge", color: "#E8C648", category: "garnishes" },
  { id: "strawberry", label: "Strawberry", color: "#D94A55", category: "garnishes" },
  { id: "citrus-twist", label: "Citrus twist", color: "#E5C94D", category: "garnishes" },
  { id: "cinnamon-stick", label: "Cinnamon stick", color: "#A45C38", category: "garnishes" },
  { id: "dehydrated-citrus", label: "Dehydrated citrus wheel", color: "#D9A246", category: "garnishes" },
  { id: "edible-flower", label: "Edible flower", color: "#C47BB2", category: "garnishes" },
  { id: "mint-sprig", label: "Mint sprig", color: "#42A86B", category: "garnishes" },
  { id: "onion-garnish", label: "Cocktail onion", color: "#D8D4AE", category: "garnishes" },
  { id: "sugar-rim", label: "Sugar rim", color: "#F4E6B0", category: "garnishes" },
  { id: "salt", label: "Salt", color: "#F3F0E3", category: "seasonings" },
  { id: "crushed-pepper", label: "Crushed pepper", color: "#72513F", category: "seasonings" },
  { id: "nutmeg", label: "Nutmeg", color: "#A4774D", category: "seasonings" },
  { id: "celery-salt", label: "Celery salt", color: "#A6A273", category: "seasonings" },
  { id: "chili-powder", label: "Chili powder", color: "#B94B32", category: "seasonings" },
  { id: "cinnamon", label: "Cinnamon", color: "#A45C38", category: "seasonings" },
  { id: "black-pepper", label: "Ground black pepper", color: "#55443A", category: "seasonings" },
  { id: "tajin", label: "Tajin", color: "#C94A38", category: "seasonings" },
  { id: "ice", label: "Ice", color: "#CDEFF8", category: "ice" },
  { id: "cubed-ice", label: "Cubed ice", color: "#BFE9F5", category: "ice" },
  { id: "large-cube-ice", label: "Large clear ice cube", color: "#B8E5F0", category: "ice" },
  { id: "pebble-ice", label: "Pebble ice", color: "#D7F2F7", category: "ice" },
  { id: "shaved-ice", label: "Shaved ice", color: "#E3F7FA", category: "ice" },
  { id: "sphere-ice", label: "Sphere ice", color: "#A9DFEF", category: "ice" },
  { id: "crushed-ice", label: "Crushed ice", color: "#D7F2F7", category: "ice" },
] as const;
// The spell helper offers only bar names, so an ingredient word always wins.
const SPELL_WORDS = CUSTOM_INGREDIENTS.map((ingredient) => ingredient.label);
// Liquors, liqueurs, wine and bitters sit together in their own section of the list.
const ALCOHOL_GROUPS = new Set(["liquors", "liqueurs", "wines", "bitters"]);
const CUSTOM_INGREDIENT_GROUPS = [
  // Spirits and bar alcohol first.
  { id: "liquors", label: "Liquors", paid: true },
  { id: "liqueurs", label: "Liqueurs", paid: true },
  // Wine and vermouth belong with the other alcohol, not down among the syrups.
  { id: "wines", label: "Wines & vermouths", paid: true },
  { id: "bitters", label: "Bitters", paid: true },
  // Ice comes before the pours: it goes in the glass first.
  { id: "ice", label: "Ice" },
  // Non-alcoholic liquid pours.
  { id: "juices", label: "Juices" },
  { id: "mixers", label: "Mixers" },
  { id: "syrups", label: "Syrups & sweeteners" },
  { id: "other", label: "Other essentials" },
  // Non-liquid ingredients and garnishes at the bottom.
  { id: "seasonings", label: "Seasonings" },
  { id: "garnishes", label: "Garnishes" },
] as const;

type CommunityMadeDrink = {
  id: string;
  name: string;
  by?: string;
  // How the maker says it is made, in their own words. It becomes the recipe's steps.
  description?: string;
  ingredients: Array<{ id: string; label: string; color: string; ounces: number; amount?: number; unit?: "oz" | "pinch" | "garnish" | "dash" | "piece" | "cup" }>;
  totalOz: number;
  glass: string;
  method: "shake" | "stir";
  /** The maker's own marks. The ingredients do not set them. */
  character?: { healthy: boolean; sweet: boolean; boozy: boolean };
};

function savedDrinkToRecipe(drink: CommunityMadeDrink): Recipe {
  const amounts = new Map<string, { label: string; color: string; ounces: number; amount: number; unit: "oz" | "pinch" | "garnish" | "dash" | "piece" | "cup" }>();
  for (const ingredient of drink.ingredients) {
    const current = amounts.get(ingredient.id);
    const unit = ingredient.unit ?? "oz";
    amounts.set(ingredient.id, {
      label: ingredient.label,
      color: ingredient.color,
      ounces: (current?.ounces ?? 0) + ingredient.ounces,
      amount: (current?.amount ?? 0) + (ingredient.amount ?? ingredient.ounces / 0.5),
      unit,
    });
  }
  const ingredients = [...amounts.values()];
  const ingredientNames = ingredients.map((ingredient) => ingredient.label);
  const verb = drink.method === "shake" ? "Shake" : "Stir";
  return {
    id: `custom-${drink.id}`,
    name: drink.name,
    na: false,
    cat: "comm",
    tag: "Custom drink",
    glass: drink.glass,
    ing: ingredients.map((ingredient) => ingredient.unit === "pinch" || ingredient.unit === "garnish" || ingredient.unit === "dash" || ingredient.unit === "piece" ? ({
      n: ingredient.label,
      a: ingredient.amount,
      u: "pinch",
      c: ingredient.color,
      fillMl: ingredient.ounces * 29.5735,
    }) : ({
      n: ingredient.label,
      a: Math.round(ingredient.ounces * 29.5735 * 100) / 100,
      u: "ml",
      c: ingredient.color,
    })),
    steps: drinkSteps(drink, ingredientNames, verb),
    ...(drink.character ? { character: drink.character } : {}),
  };
}

// One line of the description is one step.
const describedSteps = (description: string) =>
  description
    .split(/\r?\n+/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);

// The maker's own description is what the recipe shows as its steps, one line each.
// A drink saved without one falls back to how it was mixed.
function drinkSteps(drink: CommunityMadeDrink, ingredientNames: string[], verb: string): string[] {
  const written = describedSteps(drink.description ?? "");
  if (written.length) return written;
  return [
    `Add ${ingredientNames.join(", ")} to the glass.`,
    `${verb} gently for 10 seconds.`,
    `Serve in the ${drink.glass.toLowerCase()}.`,
  ];
}

function savedIngredientSummary(drink: CommunityMadeDrink): string {
  const amounts = new Map<string, { label: string; ounces: number; amount: number; unit: "oz" | "pinch" | "garnish" | "dash" | "piece" | "cup" }>();
  for (const ingredient of drink.ingredients) {
    const current = amounts.get(ingredient.id);
    const unit = ingredient.unit ?? "oz";
    amounts.set(ingredient.id, {
      label: ingredient.label,
      ounces: (current?.ounces ?? 0) + ingredient.ounces,
      amount: (current?.amount ?? 0) + (ingredient.amount ?? ingredient.ounces / 0.5),
      unit,
    });
  }
  return [...amounts.values()].map((ingredient) => ingredient.unit === "pinch"
    ? `${ingredient.label} ${ingredient.amount} ${ingredient.amount === 1 ? "pinch" : "pinches"}`
    : ingredient.unit === "garnish" ? `${ingredient.label} garnish`
      : ingredient.unit === "dash" ? `${ingredient.label} ${ingredient.amount} ${ingredient.amount === 1 ? "dash" : "dashes"}`
        : ingredient.unit === "piece" ? `${ingredient.amount} ${ingredient.label}`
        : `${ingredient.label} ${ingredient.ounces.toFixed(1)} oz`,
  ).join(" · ");
}

const INGREDIENT_DESCRIPTORS = new Set([
  "fresh",
  "unsweetened",
  "blanco",
  "brewed",
  "cooled",
  "cold",
  "hot",
  "frozen",
  "chilled",
  "crushed",
  "large",
  "simple",
  "white",
  "aromatic",
]);
const GENERIC_INGREDIENT_WORDS = new Set(["juice", "water", "syrup", "milk", "tea", "puree"]);
const DISTINCTIVE_INGREDIENT_WORDS = new Set(["wheel", "wedge", "peel", "stick", "shaker", "serving"]);
const INGREDIENT_NAME_FILLER_WORDS = new Set(["for", "the", "to", "in", "with", "and", "of"]);

function normalizedWords(value: string): string[] {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function ingredientMatchWords(name: string): string[] {
  const ingredientWords = normalizedWords(name).filter(
    (word) => word.length > 2 && !INGREDIENT_DESCRIPTORS.has(word),
  );
  const specificWords = ingredientWords.filter((word) => !GENERIC_INGREDIENT_WORDS.has(word));
  const distinctiveWords = ingredientWords.filter((word) => DISTINCTIVE_INGREDIENT_WORDS.has(word));
  return distinctiveWords.length > 0
    ? distinctiveWords
    : specificWords.length > 0
      ? specificWords
      : ingredientWords;
}

function ingredientDisplayWords(name: string): string[] {
  const displayWords = normalizedWords(name).filter(
    (word) =>
      word.length > 2 &&
      !INGREDIENT_NAME_FILLER_WORDS.has(word) &&
      !INGREDIENT_DESCRIPTORS.has(word) &&
      !DISTINCTIVE_INGREDIENT_WORDS.has(word),
  );
  const keyWords = displayWords.filter((word) => !GENERIC_INGREDIENT_WORDS.has(word));
  return keyWords.length > 0 ? keyWords : displayWords;
}

function stepIngredientIndices(recipe: Recipe, step: string): number[] {
  const stepWords = new Set(normalizedWords(step));

  return recipe.ing.flatMap((ingredient, index) => {
    return ingredientMatchWords(ingredient.n).some((word) => stepWords.has(word)) ? [index] : [];
  });
}

function IngredientWordText({
  text,
  matchingWords,
  active,
}: {
  text: string;
  matchingWords: Set<string>;
  active: boolean;
}) {
  return text.split(/([\p{L}\p{N}]+)/gu).map((part, index) => {
    const word = normalizedWords(part)[0];
    return active && word && matchingWords.has(word) ? (
      <span key={`${word}-${index}`} className="ingredient-word-glow">
        {part}
      </span>
    ) : (
      part
    );
  });
}

function isGarnishStep(step: string): boolean {
  return /\bgarnish\b|\bfloat\b|\bdrop (?:it|them) in\b|\btwist\b|\bsalted rim\b|\bthen add the cherry\b/i.test(
    step,
  );
}

function actionTypesForStep(step: string): Array<"shake" | "stir"> {
  const actions: Array<"shake" | "stir"> = [];
  if (/\bshake\w*\b/i.test(step)) actions.push("shake");
  if (/\bstir\w*\b/i.test(step)) actions.push("stir");
  return actions;
}

function CategoryIcon({ category }: { category: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {category === "home" ? (
        <>
          <path d="M6 4h12l-1 16H7L6 4Z" />
          <path d="M7 10h10" />
        </>
      ) : category === "all" ? (
        <>
          <path d="M4 5.5A2 2 0 0 1 6 3.5h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v-14Z" />
          <path d="M18 5.5a2 2 0 0 0-2-2h-2v16h2a2 2 0 0 1 2 2V5.5Z" />
          <path d="M9 3.5v7l2-1.6 2 1.6v-7" />
        </>
      ) : category === "alc" ? (
        <>
          <path d="M5 3h14l-2 7a5 5 0 0 1-10 0L5 3Z" />
          <path d="M12 15v6M8 21h8" />
        </>
      ) : category === "healthy" ? (
        // The same leaf, shot and sweet that the playground marks a mix with.
        <>
          <path d="M4 20c0-8 5-14 16-15 1 11-5 16-13 16H4z" />
          <path d="M6 18C9 14 12 12 17 10" />
        </>
      ) : category === "boozy" ? (
        <>
          <path d="M5 4h14l-2 15a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 4z" />
          <path d="M6.2 10h11.6" />
        </>
      ) : category === "sweet" ? (
        <>
          <circle cx="12" cy="12" r="5" />
          <path d="M7.5 8.5 4 5M16.5 8.5 20 5M7.5 15.5 4 19M16.5 15.5 20 19" />
        </>
      ) : category === "sodas" ? (
        <>
          <path d="M7 8h10l-1 12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2L7 8Z" />
          <path d="M6 8h12M13 8l2-5h3" />
          <circle cx="10.5" cy="13.5" r="0.8" />
          <circle cx="13.5" cy="16" r="0.8" />
        </>
      ) : category === "juices" ? (
        <>
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 4v16M4 12h16M6.3 6.3l11.4 11.4M17.7 6.3 6.3 17.7" />
        </>
      ) : category === "seasonal" ? (
        <>
          <path d="M12 2v20M4.9 6l14.2 12M19.1 6 4.9 18" />
          <path d="m9.5 4.5 2.5 2 2.5-2M9.5 19.5l2.5-2 2.5 2" />
        </>
      ) : (
        <>
          <circle cx="9" cy="8" r="3" />
          <path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1" />
        </>
      )}
    </svg>
  );
}

// What a drink is, in one word: the same three the playground marks show.
function drinkKind(recipe: Recipe): string {
  // A dirty soda is a soda first: its taste does not make it a Sweet drink here.
  if (DIRTY_SODA_IDS.has(recipe.id)) return "Sodas";
  // The free juices are juices first, even though their fruit reads healthy.
  if (JUICE_IDS.has(recipe.id)) return "Juices";
  const character = characterOfRecipe(recipe);
  if (character.boozy) return "Boozy";
  if (character.sweet) return "Sweet";
  if (character.healthy) return "Healthy";
  return recipe.na ? "Non-alcoholic" : "Boozy";
}

function DrinkGlassIcon({ glass }: { glass: string }) {
  const kind = glass.toLowerCase();
  if (/martini|coupe|cocktail glass/.test(kind)) {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16l-8 8-8-8Z" /><path d="M12 13v6m-4 0h8" /></svg>;
  }
  if (/mug|coffee/.test(kind)) {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h12v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V7Z" /><path d="M17 9h1.5a2.5 2.5 0 0 1 0 5H17M8 4v1m4-1v1" /></svg>;
  }
  if (/wine|flute|champagne/.test(kind)) {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10l-1 6a4 4 0 0 1-8 0L7 4Z" /><path d="M12 14v6m-4 0h8" /></svg>;
  }
  if (/shaker|tin/.test(kind)) {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10l-1 16H8L7 4Z" /><path d="M8 8h8" /></svg>;
  }
  if (/rocks|old fashioned|lowball/.test(kind)) {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14l-1 13H6L5 7Z" /><path d="M6 11h12" /></svg>;
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12l-1.5 16h-9L6 4Z" /><path d="M7 9h10" /></svg>;
}

function OpenHandIcon() {
  return <Hand size={19} strokeWidth={1.7} aria-hidden="true" />;
}

// Liquids are poured in ounces; everything else is counted in its own unit.
const POUR_AMOUNTS = [0.5, 1, 1.5, 2];
// Ice is measured in cups, half a cup and up, and never counts toward the glass fill.
const ICE_AMOUNTS = [0.5, 1, 1.5, 2, 2.5, 3];
const POURED_CATEGORIES = new Set(["liquors", "liqueurs", "juices", "mixers", "wines", "syrups", "other"]);
const UNIT_OF_CATEGORY: Record<string, "pinch" | "dash" | "piece" | "garnish" | "cup"> = {
  seasonings: "pinch",
  bitters: "dash",
  garnishes: "garnish",
  ice: "cup",
};
const UNIT_WORDS = {
  pinch: ["pinch", "pinches"],
  dash: ["dash", "dashes"],
  piece: ["portion", "portions"],
  garnish: ["garnish", "garnishes"],
  cup: ["cup", "cups"],
} as const;
const HALF_CUP = 0.5;
// A cup of ice fills eight ounces of the glass, so half a cup fills four.
const OUNCES_PER_CUP = 8;
// Cups read as fractions: "½ cup", "1½ cups", "2½ cups".
const fractionOf = (value: number) => {
  const whole = Math.floor(value);
  const half = value - whole >= 0.5;
  if (!half) return `${whole}`;
  return whole === 0 ? "½" : `${whole}½`;
};

function IngredientUnitIcon({ category }: { category: string }) {
  if (category === "seasonings") return <OpenHandIcon />;
  if (category === "bitters") {
    return <svg className="ingredient-unit-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5S6.5 10 6.5 14.5a5.5 5.5 0 0 0 11 0C17.5 10 12 3.5 12 3.5Z" /><path d="M9.5 15.5a2.5 2.5 0 0 0 2.5 2.5" /></svg>;
  }
  return <svg className="ingredient-unit-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9.5 12 4l8.5 5.5L12 20 3.5 9.5Z" /><path d="M3.5 9.5h17M12 4l-1.5 5.5L12 20" /></svg>;
}

function CustomDrinkLab({ onSavePersonal, onShareCommunity, isSubscriber, onRequestSubscription, onBuildingChange }: {
  onSavePersonal: (drink: CommunityMadeDrink) => void;
  onShareCommunity: (drink: CommunityMadeDrink) => void;
  isSubscriber: boolean;
  onRequestSubscription: () => void;
  // Tells the app whether a drink is on the bench, so a return to the app keeps it.
  onBuildingChange?: (building: boolean) => void;
}) {
  // A pour is the ingredient plus how much of it went in this time.
  type Pour = (typeof CUSTOM_INGREDIENTS)[number] & { amount?: number };
  const [pours, setPours] = useState<Pour[]>([]);
  // The maker says what the drink is. The ingredients never set these marks.
  const [character, setCharacter] = useState({ healthy: false, sweet: false, boozy: false });
  const [drinkName, setDrinkName] = useState("");
  // What the reader typed about the ingredients they have, and the steps the
  // builder wrote from it. The steps are kept with the drink, one line each.
  const [drinkRequest, setDrinkRequest] = useState("");
  const [drinkDescription, setDrinkDescription] = useState("");
  const [pourAmount, setPourAmount] = useState(0.5);
  // A pour, a name or a written request counts as a drink on the bench.
  const building = pours.length > 0 || drinkName.trim() !== "" || drinkRequest.trim() !== "";
  useEffect(() => {
    onBuildingChange?.(building);
    // Leaving the bench lets the start rule work again on the next visit.
    return () => onBuildingChange?.(false);
  }, [building, onBuildingChange]);
  // Half an ounce and up for liquids; one and up for pinches, dashes, leaves and garnishes.
  const amountsFor = (category: string) => (category === "ice" ? ICE_AMOUNTS : POUR_AMOUNTS);
  const measure = (category: string, amount = pourAmount) => {
    if (POURED_CATEGORIES.has(category)) return { value: amount, unit: "oz" as const };
    if (category === "ice") return { value: Math.max(HALF_CUP, amount), unit: "cup" as const };
    return { value: Math.max(1, Math.round(amount * 2)), unit: UNIT_OF_CATEGORY[category] ?? "piece" };
  };
  const amountFor = (category: string) => measure(category);
  const amountLabel = (category: string, amount = pourAmount) => {
    const { value, unit } = measure(category, amount);
    if (unit === "oz") return `${value} oz`;
    const count = unit === "cup" ? fractionOf(value) : `${value}`;
    // Half a cup is still "cup", not "cups".
    const plural = value > 1;
    return `${count} ${plural ? UNIT_WORDS[unit][1] : UNIT_WORDS[unit][0]}`;
  };
  // What one pour adds, read the way the list beside the glass shows it.
  const pourAmountLabel = (pour: Pour) => {
    const amount = pour.amount ?? 0.5;
    if (POURED_CATEGORIES.has(pour.category)) {
      return `${Number.isInteger(amount) ? amount : amount.toFixed(1)} oz`;
    }
    if (pour.category === "ice") return `${fractionOf(Math.max(HALF_CUP, amount))} cup`;
    const unit = UNIT_OF_CATEGORY[pour.category] ?? "piece";
    const count = Math.max(1, Math.round(amount));
    return `${count} ${UNIT_WORDS[unit][count === 1 ? 0 : 1]}`;
  };
  // How much of one ingredient is in the glass now, in that ingredient's own unit.
  const pouredOf = (id: string) =>
    pours.reduce((total, pour) => (pour.id === id ? total + (pour.amount ?? 0.5) : total), 0);
  const pouredLabel = (category: string, total: number) => {
    if (POURED_CATEGORIES.has(category)) return Number.isInteger(total) ? `${total}` : total.toFixed(1);
    if (category === "ice") return fractionOf(total);
    return `${Math.round(total)}`;
  };
  const [mixing, setMixing] = useState<"shake" | "stir" | null>(null);
  const [mixed, setMixed] = useState(false);
  const [served, setServed] = useState(false);
  const [saveDestination, setSaveDestination] = useState<"personal" | "community" | null>(null);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [mixMethod, setMixMethod] = useState<"shake" | "stir">("shake");
  // The playground opens with the Ingredients dropdown and every category collapsed.
  const [ingredientsMenuOpen, setIngredientsMenuOpen] = useState(false);
  const [openIngredientCategory, setOpenIngredientCategory] = useState<string | null>(null);
  // The alcohol section opens with the list, so its groups are one tap away.
  const [alcoholOpen, setAlcoholOpen] = useState(true);
  // What the reader typed in the ingredient search, which looks across every group.
  const [ingredientSearch, setIngredientSearch] = useState("");
  const ingredientsListRef = useRef<HTMLDivElement | null>(null);
  const [feedback, setFeedback] = useState("Choose ingredients to start your drink.");
  // Liquid is counted in half ounces, and anything else in whole portions, so the glass
  // only ever lands on a marked line.
  // Poured liquid counts in ounces. A cup of ice is eight ounces of the glass, but only
  // when the drink is stirred: ice in a shaken drink is strained out before the pour, so
  // it never fills the glass.
  const totalOz = pours.reduce((total, pour) => {
    if (POURED_CATEGORIES.has(pour.category)) return total + (pour.amount ?? 0.5);
    if (pour.category === "ice" && mixMethod === "stir") {
      return total + (pour.amount ?? HALF_CUP) * OUNCES_PER_CUP;
    }
    return total;
  }, 0);
  const totalOzLabel = Number.isInteger(totalOz) ? `${totalOz}` : totalOz.toFixed(1);
  // The glass follows what is in it. There are no marked lines to hit any more, so
  // any drink with something in it can be mixed and served.
  const servedGlass = glassFor(totalOz);
  const canServe = pours.length > 0 && totalOz > 0;
  // A wing runs from each colour layer out to the name of that ingredient.
  // Garnishes and bitters add no layer, so they get no wing.
  const wingPours = pours
    .filter((pour) => pour.category !== "garnishes" && pour.category !== "bitters")
    .slice(0, 8);
  let wingBase = 0;
  const wings = wingPours.map((pour) => {
    const amount = pour.amount ?? 0.5;
    // The same scale the layers use, so the line touches its own colour band.
    // The liquid stops 2% above the wrap's bottom, at the glass's rim line.
    const attach = 98 - ((wingBase + amount / 2) / 18) * 100;
    wingBase += amount;
    return {
      key: `${pour.id}-${wingBase}`,
      label: pour.label,
      amount: pourAmountLabel(pour),
      color: pour.color,
      attach,
      labelY: attach,
    };
  });
  // Spread the labels down the right side, level with the middle of the liquid, so
  // every wing has room and no two names overlap.
  wings.sort((a, b) => a.labelY - b.labelY);
  const wingGap = Math.min(14, 88 / Math.max(1, wings.length - 1));
  const wingSpan = wingGap * Math.max(0, wings.length - 1);
  const wingMean = wings.reduce((sum, wing) => sum + wing.attach, 0) / Math.max(1, wings.length);
  const wingStart = Math.max(4, Math.min(wingMean - wingSpan / 2, 96 - wingSpan));
  wings.forEach((wing, index) => {
    wing.labelY = Math.max(4, Math.min(96, wingStart + index * wingGap));
  });
  // Garnishes and bitters add no layer, so they have no wing. One short line keeps
  // their amounts in view without bringing back the full list.
  const extras = pours.filter(
    (pour) => pour.category === "garnishes" || pour.category === "bitters",
  );
  const makeSavedDrink = (): CommunityMadeDrink => ({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: drinkName.trim() || "Your Custom Mix",
    description: drinkDescription.trim(),
    ingredients: pours.map((pour) => ({
      id: pour.id,
      label: pour.label,
      color: pour.color,
      ounces: POURED_CATEGORIES.has(pour.category)
        ? (pour.amount ?? 0.5)
        : pour.category === "ice" && mixMethod === "stir" ? (pour.amount ?? HALF_CUP) * OUNCES_PER_CUP : 0,
      amount: POURED_CATEGORIES.has(pour.category) ? (pour.amount ?? 0.5) : amountFor(pour.category).value,
      unit: POURED_CATEGORIES.has(pour.category) ? "oz" : (UNIT_OF_CATEGORY[pour.category] ?? "piece"),
    })),
    totalOz,
    glass: servedGlass,
    method: mixMethod,
    character,
  });

  // Escape closes the save dialog or minimizes the open Ingredients dropdown.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (saveDialogOpen) setSaveDialogOpen(false);
      else if (ingredientsMenuOpen) setIngredientsMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [saveDialogOpen, ingredientsMenuOpen]);

  useEffect(() => {
    if (!ingredientsMenuOpen) return;
    const onOutside = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      // A control that its own click removed is still part of the list.
      if (!target.isConnected) return;
      if (target.closest(".custom-ingredients-dropdown")) return;
      setIngredientsMenuOpen(false);
    };
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("click", onOutside);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("click", onOutside);
    };
  }, [ingredientsMenuOpen]);

  useEffect(() => {
    if (!mixing) return;
    const timer = window.setTimeout(() => {
      setMixing(null);
      setMixed(true);
      setServed(false);
      setFeedback("Your drink is mixed and ready to serve.");
    }, mixing === "shake" ? 900 : 1150);
    return () => window.clearTimeout(timer);
  }, [mixing]);

  // Reads the sentence, pours what it names, and writes the drink's steps for it.
  const buildFromRequest = () => {
    const plan = planDrink(drinkRequest, CUSTOM_INGREDIENTS);
    if (!plan) {
      setFeedback("Name at least one ingredient and I will build the drink.");
      return;
    }
    // Alcohol stays behind Pour Plus, whichever way the ingredient gets in the glass.
    if (!isSubscriber && plan.pours.some((pour) => ALCOHOL_GROUPS.has(pour.category))) {
      onRequestSubscription();
      return;
    }
    setPours(plan.pours.map((pour) => ({ ...pour }) as Pour));
    setDrinkName(plan.name);
    setDrinkDescription(plan.steps.join("\n"));
    setMixMethod(plan.method);
    setMixing(null);
    setMixed(false);
    setServed(false);
    setSaveDestination(null);
    setSaveDialogOpen(false);
    setFeedback(`${plan.totalOz} oz in a ${plan.glass.toLowerCase()}. Mix and serve when it looks right.`);
  };

  const addIngredient = (ingredient: (typeof CUSTOM_INGREDIENTS)[number], amount = 0.5) => {
    if (pours.length >= 32 || mixing) return;
    setPours((current) => [...current, { ...ingredient, amount }]);
    setMixed(false);
    setServed(false);
    setSaveDestination(null);
    setSaveDialogOpen(false);
    setFeedback("Land on a marked glass line, then shake and serve.");
  };

  const undoPour = () => {
    setPours((current) => current.slice(0, -1));
    setMixed(false);
    setServed(false);
    setSaveDestination(null);
    setSaveDialogOpen(false);
  };

  const reset = () => {
    setPours([]);
    setCharacter({ healthy: false, sweet: false, boozy: false });
    setMixing(null);
    setMixed(false);
    setServed(false);
    setSaveDestination(null);
    setSaveDialogOpen(false);
    setFeedback("Choose ingredients to start your drink.");
  };

  // Groups that Pour Plus holds, so a search result from them asks for it too.
  const paidGroups = new Set(
    CUSTOM_INGREDIENT_GROUPS.filter((group) => "paid" in group && group.paid).map((group) => group.id),
  );
  // One ingredient button, used by the groups and by the search results alike.
  const ingredientButton = (ingredient: (typeof CUSTOM_INGREDIENTS)[number], paid: boolean) => {
    const inGlass = pouredOf(ingredient.id);
    const shown = pouredLabel(ingredient.category, inGlass);
    return (
      <button
        key={ingredient.id}
        type="button"
        className="custom-splash"
        data-ingredient={ingredient.id}
        aria-label={`Add ${amountLabel(ingredient.category)} of ${ingredient.label}`}
        disabled={pours.length >= 32 || Boolean(mixing)}
        onClick={() => {
          if (paid && !isSubscriber) {
            onRequestSubscription();
            return;
          }
          addIngredient(
            ingredient,
            POURED_CATEGORIES.has(ingredient.category) ? pourAmount : measure(ingredient.category).value,
          );
        }}
      >
        <i style={{ background: ingredient.color }} />
        <span>{ingredient.label}</span>
        {/* What is poured already, not what the next tap adds. */}
        <b className="custom-splash-amount" title={`${shown} in your drink`}>
          <span>{shown}</span>
          <IngredientUnitIcon category={ingredient.category} />
        </b>
      </button>
    );
  };

  // The search box offers the ingredient name the reader is spelling.
  const searchSuggestion = useMemo(
    () =>
      ingredientSearch.trim()
        ? suggestFor(ingredientSearch, ingredientSearch.length, SPELL_WORDS, 1)[0]
        : undefined,
    [ingredientSearch],
  );

  // The search narrows the whole list: the name of an ingredient or of its group.
  const ingredientQuery = ingredientSearch.trim().toLowerCase();
  const ingredientResults = ingredientQuery
    ? CUSTOM_INGREDIENTS.filter((ingredient) => {
        const group = CUSTOM_INGREDIENT_GROUPS.find((entry) => entry.id === ingredient.category);
        return (
          ingredient.label.toLowerCase().includes(ingredientQuery) ||
          (group?.label ?? "").toLowerCase().includes(ingredientQuery)
        );
      }).sort((a, b) => a.label.localeCompare(b.label))
    : [];

  // A finger drag that reaches the top or the bottom of the list must not carry on
  // into the page behind it. overscroll-behavior does this on new browsers; this
  // guard does it on the rest, where a touch drag would otherwise move the page.
  useEffect(() => {
    const list = ingredientsListRef.current;
    if (!list) return;
    let startY = 0;
    const onStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      startY = event.touches[0]!.clientY;
    };
    const onMove = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const dy = event.touches[0]!.clientY - startY;
      const max = list.scrollHeight - list.clientHeight;
      const atTop = list.scrollTop <= 0;
      const atEnd = list.scrollTop >= max - 1;
      // Down at the top, or up at the end: the rest of the drag belongs to no one.
      if ((dy > 0 && atTop) || (dy < 0 && atEnd)) event.preventDefault();
    };
    list.addEventListener("touchstart", onStart, { passive: true });
    list.addEventListener("touchmove", onMove, { passive: false });
    return () => {
      list.removeEventListener("touchstart", onStart);
      list.removeEventListener("touchmove", onMove);
    };
  }, []);

  // A search takes the list to the ingredient's own group: the group opens and the
  // list scrolls to it, so the ingredient shows in its place instead of a flat list.
  useEffect(() => {
    const query = ingredientSearch.trim().toLowerCase();
    if (!query) return;
    // A group name in the box opens that whole group: "ice" opens the ice list.
    const groupHit = CUSTOM_INGREDIENT_GROUPS.find(
      (entry) => entry.label.toLowerCase() === query,
    );
    const match = groupHit
      ? undefined
      : CUSTOM_INGREDIENTS.find((ingredient) => {
          const group = CUSTOM_INGREDIENT_GROUPS.find((entry) => entry.id === ingredient.category);
          return (
            ingredient.label.toLowerCase().includes(query) ||
            (group?.label ?? "").toLowerCase().includes(query)
          );
        });
    const category = groupHit ? groupHit.id : match?.category;
    if (!category) return;
    setOpenIngredientCategory(category);
    if (ALCOHOL_GROUPS.has(category)) setAlcoholOpen(true);
    // Wait for the group to open, then bring it to the top of the list.
    const timer = window.setTimeout(() => {
      const list = ingredientsListRef.current;
      const group = list?.querySelector<HTMLElement>(
        `[data-ingredient-group="${category}"]`,
      );
      if (!list || !group) return;
      // The search row stays at the top, so the group lands just below it.
      const row = list.querySelector<HTMLElement>(".custom-ingredient-search-row");
      const offset = (row?.offsetHeight ?? 0) + 6;
      // A named group lands on its header; otherwise the ingredient itself shows.
      const target = groupHit
        ? group
        : (match && list.querySelector<HTMLElement>(`[data-ingredient="${match.id}"]`)) ?? group;
      list.scrollTop += target.getBoundingClientRect().top - list.getBoundingClientRect().top - offset;
    }, 90);
    return () => window.clearTimeout(timer);
  }, [ingredientSearch]);

  const groupDetails = (group: (typeof CUSTOM_INGREDIENT_GROUPS)[number]) => (
    <details
      key={group.id}
      data-ingredient-group={group.id}
      className="custom-ingredient-group"
      open={openIngredientCategory === group.id}
      onToggle={(event) => {
        // Read the element itself: the state may not have caught up yet.
        const isOpen = event.currentTarget.open;
        setOpenIngredientCategory((current) => {
          if (isOpen) return group.id;
          return current === group.id ? null : current;
        });
      }}
    >
      <summary
        aria-label={("paid" in group && group.paid) && !isSubscriber ? `${group.label}, Pour Plus required` : group.label}
        // The list opens and closes from its own state, not the browser's toggle,
        // so the first tap after opening the playground works every time.
        onClick={(event) => {
          if (("paid" in group && group.paid) && !isSubscriber) {
            event.preventDefault();
            onRequestSubscription();
            return;
          }
          event.preventDefault();
          setOpenIngredientCategory((current) => (current === group.id ? null : group.id));
        }}
      >
        <span>{group.label}</span>
        {("paid" in group && group.paid) && !isSubscriber ? <span className="custom-group-lock"><LockIcon size={14} /></span> : null}
      </summary>
      <div className="custom-splash-group">
        <div className="custom-splash-amounts" role="group" aria-label={`How much each tap adds in ${group.label}`}>
          {amountsFor(group.id).map((amount) => (
            <button
              key={amount}
              type="button"
              className={measure(group.id).value === measure(group.id, amount).value ? "custom-amount on" : "custom-amount"}
              aria-pressed={measure(group.id).value === measure(group.id, amount).value}
              onClick={() => setPourAmount(amount)}
            >
              +{amountLabel(group.id, amount)}
            </button>
          ))}
        </div>
        {CUSTOM_INGREDIENTS.filter((ingredient) => ingredient.category === group.id)
          .sort((a, b) => a.label.localeCompare(b.label))
          .map((ingredient) => ingredientButton(ingredient, "paid" in group && group.paid))}
      </div>
    </details>
  );

  return (
    <div className="custom-screen" role="dialog" aria-modal="true" aria-labelledby="custom-title">
      <div className="custom-menu">
        <header className="custom-heading">
          <p>Pour</p>
          <h1 id="custom-title">Build a custom drink</h1>
          <span>Tell the builder what you have, or pour it yourself, one ingredient at a time.</span>
        </header>
        <div className="custom-game">
          <section className="custom-visual" aria-label="Your custom glass">
            <div className="custom-glass-wrap">
              <div className={`custom-glass${mixing === "shake" ? " shake" : ""}`}>
              <div className="custom-liquid">
                {pours.filter((pour) => pour.category !== "garnishes" && pour.category !== "bitters").map((pour, index) => (
                  <div
                    key={`${pour.id}-${index}`}
                    className="custom-layer"
                    // A measured pour fills its ounces of the 18 oz glass. A garnish adds nothing.
                    style={{
                      background: pour.color,
                      height: `calc(${(((pour.amount ?? 0.5) / 18) * 100).toFixed(4)}% + 1px)`,
                    }}
                  />
                ))}
              </div>
              {/* The glass wears the recipes book's shape: one clean outline, with no
                  marked lines across it. */}
              <svg
                className="custom-glass-outline"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d="M2 2H98L89 98H11Z" />
              </svg>
              </div>
              {/* Each wing bends out of its colour band and ends at the ingredient's name. */}
              {wings.length > 0 ? (
                <div className="custom-wings">
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    {wings.map((wing) => (
                      <path
                        key={wing.key}
                        d={`M100 ${wing.attach.toFixed(2)} L 106 ${wing.labelY.toFixed(2)} L 110 ${wing.labelY.toFixed(2)}`}
                        stroke={wing.color}
                      />
                    ))}
                  </svg>
                  {wings.map((wing) => (
                    <span
                      key={wing.key}
                      className="custom-wing"
                      style={{
                        top: `${wing.labelY.toFixed(2)}%`,
                        color: `color-mix(in srgb, ${wing.color} 70%, var(--foreground))`,
                      }}
                      aria-hidden="true"
                    >
                      <span>{wing.label}</span>
                      <b>{wing.amount}</b>
                    </span>
                  ))}
                </div>
              ) : null}
              {mixing === "stir" ? (
                <svg className="custom-spoon" viewBox="0 0 30 110" fill="none" aria-hidden="true">
                  <path d="M15 4v72" stroke="#8B5A35" strokeWidth="6" strokeLinecap="round" />
                  <ellipse cx="15" cy="88" rx="8" ry="15" fill="#B9814E" stroke="#754525" strokeWidth="3" />
                  <path d="M12 82c-2 5-2 9 0 12" stroke="#E4B77F" strokeWidth="2" strokeLinecap="round" />
                </svg>
              ) : null}
            </div>
            <p className="custom-fill">{totalOzLabel} / 18 oz capacity</p>
            <strong>{drinkName.trim() || "Your Custom Mix"}</strong>
            {extras.length > 0 ? (
              <p className="custom-extras">
                {extras.map((pour) => `${pour.label} ${pourAmountLabel(pour)}`).join(" · ")}
              </p>
            ) : null}
          </section>
          <section className="custom-controls" aria-label="Custom drink controls">
            <label className="custom-name-label" htmlFor="custom-drink-name">Name your drink</label>
            <input
              id="custom-drink-name"
              className="custom-name"
              value={drinkName}
              maxLength={32}
              placeholder="Your Custom Mix"
              onChange={(event) => setDrinkName(event.target.value)}
            />
            <DrinkRequest
              value={drinkRequest}
              labels={SPELL_WORDS}
              onChange={setDrinkRequest}
              onBuild={buildFromRequest}
            />
            <div className="custom-ingredients">
              <details
                className="custom-ingredients-dropdown"
                open={ingredientsMenuOpen}
                onToggle={(event) => {
                  const isOpen = event.currentTarget.open;
                  setIngredientsMenuOpen(isOpen);
                  // Closing the list closes every group inside it too.
                  if (!isOpen) {
                    setOpenIngredientCategory(null);
                    setAlcoholOpen(false);
                  }
                }}
              >
                <summary
                  id="custom-ingredients-label"
                  onClick={(event) => {
                    event.preventDefault();
                    if (ingredientsMenuOpen) {
                      // A closed list takes its groups with it.
                      setOpenIngredientCategory(null);
                      setAlcoholOpen(false);
                    }
                    setIngredientsMenuOpen(!ingredientsMenuOpen);
                  }}
                >
                  <span>Ingredients</span>
                </summary>
                {/* The search sits above the scrolling list, so nothing can pass it. */}
                <div className="custom-ingredient-search-row">
                  <input
                    type="search"
                    className="custom-ingredient-search"
                    aria-label="Search ingredients"
                    placeholder="Search ingredients"
                    value={ingredientSearch}
                    onChange={(event) => setIngredientSearch(event.target.value)}
                  />
                  {searchSuggestion ? (
                    <div className="custom-spell-row custom-search-spell">
                      <span className="custom-spell-label">Did you mean</span>
                      <button
                        type="button"
                        className="custom-spell"
                        aria-label={`Search for ${searchSuggestion.text}`}
                        onClick={() => setIngredientSearch(searchSuggestion.text)}
                      >
                        {searchSuggestion.text}
                      </button>
                    </div>
                  ) : null}
                </div>
                <div className="custom-splashes" role="group" aria-labelledby="custom-ingredients-label" ref={ingredientsListRef}>
                  {ingredientQuery && ingredientResults.length === 0 ? (
                    <p className="custom-ingredient-note">No ingredients match “{ingredientSearch.trim()}”.</p>
                  ) : null}
                  <>
                  <details
                    className="custom-ingredient-section"
                    // Pour Plus holds the whole section: without it the list stays shut.
                    open={isSubscriber && alcoholOpen}
                    onToggle={(event) => {
                      if (!isSubscriber) {
                        event.currentTarget.open = false;
                        return;
                      }
                      setAlcoholOpen(event.currentTarget.open);
                    }}
                  >
                    {/* Green with Pour Plus; grey and locked while the paywall holds it. */}
                    <summary
                      aria-label={isSubscriber ? "Alcohol" : "Alcohol, Pour Plus required"}
                      onClick={(event) => {
                        event.preventDefault();
                        if (!isSubscriber) {
                          onRequestSubscription();
                          return;
                        }
                        setAlcoholOpen((open) => !open);
                      }}
                    >
                      <span className={isSubscriber ? "custom-section-label unlocked" : "custom-section-label locked"}>
                        Alcohol
                      </span>
                      {isSubscriber ? null : <span className="custom-group-lock"><LockIcon size={14} /></span>}
                    </summary>
                    <div className="custom-ingredient-section-body">
                      {CUSTOM_INGREDIENT_GROUPS.filter((group) => ALCOHOL_GROUPS.has(group.id)).map(groupDetails)}
                    </div>
                  </details>
                  {CUSTOM_INGREDIENT_GROUPS.filter((group) => !ALCOHOL_GROUPS.has(group.id)).map(groupDetails)}
                  </>
                </div>
              </details>
            </div>
            <div className="custom-actions">
              <button type="button" className="chip" disabled={pours.length === 0 || Boolean(mixing)} onClick={undoPour}>
                Undo pour
              </button>
              <button type="button" className="chip" disabled={pours.length === 0 || Boolean(mixing)} onClick={reset}>
                Empty glass
              </button>
            </div>
            <p className="custom-feedback" aria-live="polite">{feedback}</p>
            <div className="custom-character" role="group" aria-label="What this mix is">
              {(
                [
                  ["healthy", "Healthy", <LeafIcon key="leaf" />],
                  ["boozy", "Boozy", <ShotIcon key="shot" />],
                  ["sweet", "Sweet", <CandyIcon key="candy" />],
                ] as const
              ).map(([key, label, icon]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={character[key]}
                  className={`custom-character-mark${character[key] ? " on" : ""}`}
                  title={character[key] ? `This mix is ${label.toLowerCase()}` : `Mark this mix ${label.toLowerCase()}`}
                  aria-label={character[key] ? `${label} drink` : `Not ${label.toLowerCase()}`}
                  onClick={() =>
                    setCharacter((current) => ({ ...current, [key]: !current[key] }))
                  }
                >
                  {icon}
                  <small>{label}</small>
                </button>
              ))}
            </div>
            <div className="custom-mix-actions">
              <button type="button" className="buy custom-serve" disabled={!canServe || Boolean(mixing)} onClick={() => {
                setMixed(false);
                setServed(false);
                setSaveDestination(null);
                setSaveDialogOpen(false);
                setMixMethod("shake");
                setFeedback("Shake, shake, shake…");
                setMixing("shake");
              }}>
                {mixing === "shake" ? "Shaking…" : served ? "Shake again" : "Shake"}
              </button>
              <button type="button" className="buy custom-serve" disabled={!canServe || Boolean(mixing)} onClick={() => {
                setMixed(false);
                setServed(false);
                setSaveDestination(null);
                setSaveDialogOpen(false);
                setMixMethod("stir");
                setFeedback("Stirring your drink…");
                setMixing("stir");
              }}>
                {mixing === "stir" ? "Stirring…" : served ? "Stir again" : "Stir"}
              </button>
            </div>
            <button
              type="button"
              className="buy custom-serve custom-serve-final"
              disabled={!canServe || Boolean(mixing) || (served && saveDestination !== null)}
              onClick={() => {
                if (served) {
                  setSaveDialogOpen(true);
                  return;
                }
                if (!mixed) {
                  // Straight to the glass: one ingredient needs no shaking or stirring first.
                  setMixMethod("stir");
                  setMixed(true);
                }
                setServed(true);
                setFeedback(`${servedGlass} pour ready! Your drink is served.`);
              }}
            >
              Serve
            </button>
          </section>
        </div>
      </div>
      {saveDialogOpen ? (
        <div className="custom-save-scrim" onClick={() => setSaveDialogOpen(false)}>
          <section
            className="custom-save-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="custom-save-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button type="button" className="custom-save-close" aria-label="Close save options" onClick={() => setSaveDialogOpen(false)}>×</button>
            <p className="custom-save-eyebrow">Drink is served</p>
            <h2 id="custom-save-title">{drinkName.trim() || "Your Custom Mix"}</h2>
            <p className="custom-save-summary">Method: {mixMethod === "shake" ? "Shaken" : "Stirred"} · Glass: {servedGlass} · Size: {totalOzLabel} oz</p>
            <div className="custom-save-dialog-actions">
              <button
                type="button"
                className="buy"
                onClick={() => {
                  if (!isSubscriber) {
                    onRequestSubscription();
                    return;
                  }
                  onSavePersonal(makeSavedDrink());
                  setSaveDestination("personal");
                  setFeedback("Saved to My drinks on this device.");
                  setSaveDialogOpen(false);
                }}
              >
                <span>Save as personal drink</span>
                {!isSubscriber ? <LockIcon size={15} /> : null}
              </button>
              <button
                type="button"
                className="buy"
                onClick={() => {
                  if (!isSubscriber) {
                    onRequestSubscription();
                    return;
                  }
                  onShareCommunity(makeSavedDrink());
                  setSaveDestination("community");
                  setFeedback("Posted to Community-made drinks on this device.");
                  setSaveDialogOpen(false);
                }}
              >
                <span>Post to Community</span>
                {!isSubscriber ? <LockIcon size={15} /> : null}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

// Fixed bubble layout so the server and the browser draw the same glass.
const BUBBLES = Array.from({ length: 16 }, (_, n) => {
  const rand = (salt: number) => {
    const x = Math.sin((n + 1) * 12.9898 + salt * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  const size = 3 + rand(1) * 4;
  return {
    left: `${18 + rand(2) * 64}%`,
    width: `${size}px`,
    height: `${size}px`,
    animationDuration: `${2 + rand(3) * 2.5}s`,
    animationDelay: `-${rand(4) * 3}s`,
  };
});

type PayMode = "sub" | "one";

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20s-7-4.35-7-9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7 3.5C19 15.65 12 20 12 20Z" />
    </svg>
  );
}

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.6l2.7 5.4 6 .9-4.3 4.2 1 5.9-5.4-2.8-5.4 2.8 1-5.9-4.3-4.2 6-.9L12 3.6Z" />
    </svg>
  );
}

function ChevronUpIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 15l6-6 6 6" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8.5" r="3.6" />
      <path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.6-3.6" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 7h14" />
      <path d="M9 7V5h6v2" />
      <path d="M7 7l1 12h8l1-12" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v10" />
      <path d="m8 10 4 4 4-4" />
      <path d="M5 18h14" />
    </svg>
  );
}

function LockIcon({
  open = false,
  size = 16,
  className = "lk",
  strokeWidth = 2,
}: {
  open?: boolean;
  size?: number;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label={open ? "Unlocked" : "Locked"}
    >
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d={open ? "M8 11V8a4 4 0 0 1 7.5-2" : "M8 11V8a4 4 0 0 1 8 0v3"} />
    </svg>
  );
}

/** False on the first paint, true right after, so CSS transitions run from the empty state. */
function useAfterPaint() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setOn(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, []);
  return on;
}

function Layer({ percent, color }: { percent: number; color: string }) {
  const on = useAfterPaint();
  return <div className="layer" style={{ height: `${on ? percent : 0}%`, background: color }} />;
}

function Garnish({ piece }: { piece: [number, number, number, number, string] }) {
  const on = useAfterPaint();
  const [left, top, width, rotate, markup] = piece;
  return (
    <div
      className={on ? "g on" : "g"}
      style={{ left: `${left}%`, top: `${top}%`, width: `${width}%` }}
    >
      <svg
        viewBox="0 0 100 100"
        style={{ transform: `rotate(${rotate}deg)` }}
        dangerouslySetInnerHTML={{ __html: markup }}
      />
    </div>
  );
}

function Stage({
  recipe,
  added,
  round,
  status,
  title,
  actionAnimation,
  onActionAnimationEnd,
}: {
  recipe: Recipe;
  added: number[];
  round: number;
  status: string;
  /** The drink's name, shown beside the glass when it is open. */
  title?: string;
  actionAnimation: "shake" | "stir" | null;
  onActionAnimationEnd: () => void;
}) {
  let filled = 0;
  let fizzy = false;
  for (const k of added) {
    filled += fillPercent(recipe, k);
    if (CARBONATED.has(recipe.ing[k]?.n ?? "")) fizzy = true;
  }
  return (
    <div className={actionAnimation ? `stage action-${actionAnimation}` : "stage"}>
      <div className="glass-wrap">
        <div
          className="glass"
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && actionAnimation === "shake") {
              onActionAnimationEnd();
            }
          }}
        >
        <div className="fill">
          {added.map((k) => {
            const ingredient = recipe.ing[k];
            if (!ingredient || (ingredient.u !== "ml" && !ingredient.fillMl)) return null;
            return (
              <Layer
                key={`${round}-${k}`}
                percent={fillPercent(recipe, k)}
                color={liquidColor(ingredient.n, ingredient.c)}
              />
            );
          })}
        </div>
        <div className="bub" style={{ height: `${filled}%` }}>
          {fizzy && filled > 0 ? BUBBLES.map((style, n) => <i key={n} style={style} />) : null}
        </div>
        <div className="gar">
          {/* A garnish lands on the glass the moment its ingredient is added. */}
          {added.flatMap((k) => {
            const ingredientName = recipe.ing[k]?.n ?? "";
            return (GARNISHES[ingredientName] ?? []).map((piece, n) => (
              <Garnish key={`${round}-${k}-${n}`} piece={piece} />
            ));
          })}
        </div>
        </div>
        {actionAnimation === "stir" ? (
          <svg
            className="spoon"
            viewBox="0 0 30 110"
            fill="none"
            aria-hidden="true"
            onAnimationEnd={(event) => {
              if (event.target === event.currentTarget) onActionAnimationEnd();
            }}
          >
            <path d="M15 4v72" stroke="#8B5A35" strokeWidth="6" strokeLinecap="round" />
            <ellipse cx="15" cy="88" rx="8" ry="15" fill="#B9814E" stroke="#754525" strokeWidth="3" />
            <path d="M12 82c-2 5-2 9 0 12" stroke="#E4B77F" strokeWidth="2" strokeLinecap="round" />
          </svg>
        ) : null}
      </div>
      <div className="stage-copy">
        {title ? <h2 className="stage-title">{title}</h2> : null}
        <p className="status" aria-live="polite">
          {status}
        </p>
      </div>
    </div>
  );
}

function BackArrowIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 12H5" />
      <path d="m11 18-6-6 6-6" />
    </svg>
  );
}

function Maker({
  recipe,
  oz,
  onToggleOz,
}: {
  recipe: Recipe;
  oz: boolean;
  onToggleOz: () => void;
}) {
  // A community drink is a finished recipe: the glass is full and nothing is added.
  const isCommunity = recipe.cat === "comm";
  const [servings, setServings] = useState(1);
  const [added, setAdded] = useState<number[]>(() =>
    recipe.cat === "comm" ? recipe.ing.map((_, index) => index) : [],
  );
  const [steps, setSteps] = useState<number[]>([]);
  const [round, setRound] = useState(0);
  const [actionQueue, setActionQueue] = useState<Array<{ type: "shake" | "stir"; stepIndex: number }>>(
    [],
  );
  const [completedActionSteps, setCompletedActionSteps] = useState<number[]>([]);

  const garnishStepIndices = recipe.steps.flatMap((step, index) =>
    isGarnishStep(step) ? [index] : [],
  );
  const nonGarnishStepIndices = recipe.steps.flatMap((step, index) =>
    isGarnishStep(step) ? [] : [index],
  );
  const nonGarnishStepsDone = nonGarnishStepIndices.every((index) => steps.includes(index));
  const actionStepIndices = recipe.steps.flatMap((step, index) =>
    !isGarnishStep(step) && actionTypesForStep(step).length > 0 ? [index] : [],
  );
  const actionStepsDone = actionStepIndices.every((index) => completedActionSteps.includes(index));
  const garnishStepSet = new Set(garnishStepIndices);
  useEffect(() => {
    const ingredientValidSteps = new Set(
      steps.filter((stepIndex) =>
        stepIngredientIndices(recipe, recipe.steps[stepIndex] ?? "").every((ingredientIndex) =>
          added.includes(ingredientIndex),
        ),
      ),
    );
    const validSteps = steps.filter(
      (stepIndex) =>
        ingredientValidSteps.has(stepIndex) &&
        recipe.steps.slice(0, stepIndex).every((_, priorIndex) =>
          steps.includes(priorIndex) && ingredientValidSteps.has(priorIndex),
        ),
    );
    if (validSteps.length !== steps.length) setSteps(validSteps);

    const validActionSteps = new Set(
      validSteps.filter((stepIndex) => {
        const step = recipe.steps[stepIndex] ?? "";
        return !isGarnishStep(step) && actionTypesForStep(step).length > 0;
      }),
    );
    setCompletedActionSteps((completed) => {
      const next = completed.filter((stepIndex) => validActionSteps.has(stepIndex));
      return next.length === completed.length ? completed : next;
    });
    setActionQueue((queue) => {
      const next = queue.filter((action) => validActionSteps.has(action.stepIndex));
      return next.length === queue.length ? queue : next;
    });
  }, [added, recipe, steps]);

  const toggle = (list: number[], k: number) =>
    list.includes(k) ? list.filter((x) => x !== k) : [...list, k];

  const finishActionAnimation = () => {
    const finished = actionQueue[0];
    if (!finished) return;
    const remaining = actionQueue.slice(1);
    if (!remaining.some((action) => action.stepIndex === finished.stepIndex)) {
      setCompletedActionSteps((completed) =>
        completed.includes(finished.stepIndex) ? completed : [...completed, finished.stepIndex],
      );
    }
    setActionQueue(remaining);
  };

  const meta =
    recipe.glass +
    (recipe.by
      ? ` · Shared by ${recipe.by}`
      : recipe.tag
        ? ` · ${recipe.tag}`
        : ` · ${drinkKind(recipe)}`);

  return (
    <>
      <Stage
        recipe={recipe}
        added={added}
        round={round}
        title={recipe.name}
        status={statusText(
          recipe,
          isCommunity ? recipe.ing.length : added.length,
          isCommunity ? recipe.steps.length : steps.length,
        )}
        actionAnimation={actionQueue[0]?.type ?? null}
        onActionAnimationEnd={finishActionAnimation}
      />
      <div className="panel">
        <p className="meta">{meta}</p>
        <div className="row">
          <div className="stepper">
            <button
              type="button"
              aria-label="Fewer servings"
              onClick={() => setServings((n) => Math.max(1, n - 1))}
            >
              −
            </button>
            <span>
              {servings}
              {servings > 1 ? " servings" : " serving"}
            </span>
            <button
              type="button"
              aria-label="More servings"
              onClick={() => setServings((n) => Math.min(MAX_SERVINGS, n + 1))}
            >
              +
            </button>
          </div>
          <button type="button" className="chip" aria-pressed={!oz} onClick={onToggleOz}>
            {oz ? "Show in mL" : "Show in oz"}
          </button>
        </div>
        <h3>Steps</h3>
        <ul>
          {recipe.steps.map((step, k) => {
            const requiredIngredients = stepIngredientIndices(recipe, step);
            const missingIngredients = requiredIngredients.filter((index) => !added.includes(index));
            const stepWords = new Set(normalizedWords(step));
            const glowingStepWords = new Set(
              requiredIngredients
                .filter((index) => added.includes(index))
                .flatMap((index) =>
                  ingredientDisplayWords(recipe.ing[index]?.n ?? "").filter((word) =>
                    stepWords.has(word),
                  ),
                ),
            );
            const priorStepsDone = recipe.steps.slice(0, k).every(
              (priorStep, priorIndex) =>
                steps.includes(priorIndex) &&
                (!actionTypesForStep(priorStep).length || completedActionSteps.includes(priorIndex)),
            );
            const garnishStep = garnishStepSet.has(k);
            const garnishWaitsForMix =
              garnishStep &&
              (!nonGarnishStepsDone || (actionStepIndices.length > 0 && !actionStepsDone));
            const ready = missingIngredients.length === 0 && priorStepsDone && !garnishWaitsForMix;
            const done = steps.includes(k) && ready;
            return (
              <li
                key={k}
                className={
                  isCommunity ? "step" : done ? "step done" : ready ? "step" : "step blocked"
                }
              >
                {isCommunity ? (
                  <span className="st">
                    <IngredientWordText text={step} matchingWords={glowingStepWords} active={false} />
                  </span>
                ) : (
                  <>
                <input
                  type="checkbox"
                  id={`s${k}`}
                  checked={done}
                  disabled={!ready}
                  title={
                    ready
                      ? undefined
                      : missingIngredients.length > 0
                        ? `Add ${missingIngredients.map((index) => recipe.ing[index]?.n).join(", ")} first`
                        : garnishWaitsForMix
                          ? "Complete the mixing steps first"
                          : "Complete the previous step first"
                  }
                  onChange={() => {
                    const nextDone = !done;
                    setSteps((list) => toggle(list, k));
                    if (!nextDone) {
                      const ingredientsToRemove = recipe.ing.flatMap((_, ingredientIndex) => {
                        const firstUseStep = recipe.steps.findIndex((candidateStep) =>
                          stepIngredientIndices(recipe, candidateStep).includes(ingredientIndex),
                        );
                        return firstUseStep >= k ? [ingredientIndex] : [];
                      });
                      setAdded((current) =>
                        current.filter((ingredientIndex) => !ingredientsToRemove.includes(ingredientIndex)),
                      );
                    }
                    const actions = actionTypesForStep(step);
                    if (actions.length > 0) {
                      if (nextDone) {
                        setCompletedActionSteps((completed) =>
                          completed.filter((stepIndex) => stepIndex !== k),
                        );
                        setActionQueue((queue) => [
                          ...queue,
                          ...actions.map((type) => ({ type, stepIndex: k })),
                        ]);
                      } else {
                        setCompletedActionSteps((completed) =>
                          completed.filter((stepIndex) => stepIndex !== k),
                        );
                        setActionQueue((queue) =>
                          queue.filter((action) => action.stepIndex !== k),
                        );
                      }
                    }
                  }}
                />
                <label className="st" htmlFor={`s${k}`}>
                  <IngredientWordText text={step} matchingWords={glowingStepWords} active />
                </label>
                  </>
                )}
              </li>
            );
          })}
        </ul>
        <h3>Ingredients</h3>
        <ul>
          {recipe.ing.map((ingredient, k) => {
            const done = added.includes(k);
            const firstUseStep = recipe.steps.findIndex((step) =>
              stepIngredientIndices(recipe, step).includes(k),
            );
            const previousStepsComplete =
              firstUseStep <= 0 ||
              recipe.steps.slice(0, firstUseStep).every(
                (step, index) =>
                  steps.includes(index) &&
                  (!actionTypesForStep(step).length || completedActionSteps.includes(index)),
              );
            const matchingWords = new Set(
              recipe.steps.flatMap((step) => {
                if (!stepIngredientIndices(recipe, step).includes(k)) return [];
                const stepWords = new Set(normalizedWords(step));
                return ingredientDisplayWords(ingredient.n).filter((word) => stepWords.has(word));
              }),
            );
            return (
              <li key={k} className={done && !isCommunity ? "done" : undefined}>
                <span className="sw" style={{ background: liquidColor(ingredient.n, ingredient.c) }} />
                <span className="nm">
                  <IngredientWordText
                    text={ingredient.n}
                    matchingWords={matchingWords}
                    active={done && !isCommunity}
                  />
                </span>
                <span className="qty">{formatQty(ingredient, servings, oz)}</span>
                {isCommunity ? null : (
                  <button
                    type="button"
                    className="btn"
                    aria-pressed={done}
                    disabled={!done && !previousStepsComplete}
                    title={!done && !previousStepsComplete ? "Complete the previous step first" : undefined}
                    aria-label={`${done ? "Added" : "Add"} ${ingredient.n}`}
                    onClick={() => setAdded((list) => toggle(list, k))}
                  >
                    {done ? "Added" : "Add"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {recipe.tag ? (
          <p className="advice">
            Wellness inspiration, not medical advice. Check with your doctor before changing your
            diet, especially if you are pregnant or on medication.
          </p>
        ) : null}
        {isCommunity ? null : (
          <button
            type="button"
            className="reset"
            onClick={() => {
              setAdded([]);
              setSteps([]);
              setActionQueue([]);
              setCompletedActionSteps([]);
              setRound((r) => r + 1);
            }}
          >
            Empty the glass
          </button>
        )}
      </div>
    </>
  );
}

function Locked({ recipe, onPay, onOpen }: { recipe: Recipe; onPay: (mode: PayMode) => void; onOpen: () => void }) {
  const community = recipe.cat === "comm";
  const subscriptionOnly = community;
  // A drink marked free opens at once instead of asking for the one-off price.
  if (recipe.free) {
    return (
      <>
        <Stage recipe={recipe} added={[]} round={0} status="Open this drink" actionAnimation={null} onActionAnimationEnd={() => {}} />
        <div className="panel">
          <p className="meta">Free to make</p>
          <div className="lockcard">
            <h3>{recipe.name}</h3>
            <button type="button" className="buy" onClick={() => onOpen()}>
              Make this drink
            </button>
            <p className="opt">For everyone, with nothing to buy.</p>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <Stage recipe={recipe} added={[]} round={0} status="Unlock to make this drink" actionAnimation={null} onActionAnimationEnd={() => {}} />
      <div className="panel">
        <p className="meta">Pour Plus recipe</p>
        <div className="lock">
          <div className="blurred" aria-hidden="true">
            {[70, 55, 80, 60, 45].map((width) => (
              <div className="sk" key={width}>
                <i style={{ width: `${width}%` }} />
              </div>
            ))}
          </div>
          <div className="lockcard">
            <LockIcon />
            <h3>{community ? "Community recipes are for members" : "Unlock this recipe"}</h3>
            <button type="button" className="buy" onClick={() => onPay("sub")}>
              Subscribe: {SUBSCRIPTION_PRICE} a month
            </button>
            <p className="opt">
              {community
                ? "Includes every alcoholic recipe too. Cancel any time."
                : "All alcoholic and community recipes. Cancel any time."}
            </p>
            {subscriptionOnly ? null : (
              <>
                <button type="button" className="buy alt" onClick={() => onPay("one")}>
                  Buy this recipe: {SINGLE_RECIPE_PRICE}
                </button>
                <p className="opt">Just {recipe.name}, yours to keep.</p>
              </>
            )}
            <p className="demo">This is a demo. No real payment is taken.</p>
          </div>
        </div>
      </div>
    </>
  );
}

/** A steady number from a drink's id, so its crowd counts never change between visits. */
const crowdSeed = (id: string, salt: number) => {
  let hash = 2166136261 ^ salt;
  for (let index = 0; index < id.length; index += 1) {
    hash ^= id.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  // Push the low bits around so neighbouring ids do not give neighbouring numbers.
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 2246822507);
  hash ^= hash >>> 13;
  return hash >>> 0;
};

const RemoveIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

const LeafIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 20c0-8 5-14 16-15 1 11-5 16-13 16H4z" />
    <path d="M6 18C9 14 12 12 17 10" />
  </svg>
);

const ShotIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 4h14l-2 15a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 4z" />
    <path d="M6.2 10h11.6" />
  </svg>
);

const CandyIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="5" />
    <path d="M7.5 8.5 4 5M16.5 8.5 20 5M7.5 15.5 4 19M16.5 15.5 20 19" />
  </svg>
);

export function PourApp({
  drinkId,
  filter,
  onPick,
  onHome,
  onFilter,
  onRecipes,
}: {
  drinkId: string;
  filter: string;
  onPick: (id: string) => void;
  onHome: () => void;
  onFilter: (filter: string) => void;
  // One replace to the Recipes book's own address: no drink, the all filter.
  onRecipes?: () => void;
}) {
  const recipe = RECIPES.find((r) => r.id === drinkId) ?? DEFAULT_RECIPE;
  // Screen-change flags: a screen that is fading out is no longer open, and nothing
  // else may paint in that gap.
  const [bookExiting, setBookExiting] = useState(false);
  const [communityLeaving, setCommunityLeaving] = useState(false);
  const [bookHandingOver, setBookHandingOver] = useState(false);
  // Categories you keep yourself, in this browser.
  const [customCategories, setCustomCategories] = useState<CustomCategory[]>([]);
  // What the reader typed in the book's search box.
  const [recipeSearch, setRecipeSearch] = useState("");
  // Drinks taken off the Recipes list. They are kept out of this browser, not deleted.
  const [removedRecipeIds, setRemovedRecipeIds] = useState<string[]>([]);
  // Categories the reader has taken away from the book. Recipes and Community never are.
  const [hiddenCategories, setHiddenCategories] = useState<string[]>([]);
  // The category being shown. The page's own filter usually decides it, but a category
  // you have just made lives here only, so it can be opened before the page catches up.
  const [ownFilter, setOwnFilter] = useState<string | null>(null);
  const activeFilter = ownFilter
    ?? (FILTERS.some((f) => f.id === filter) || customCategories.some((c) => c.id === filter) ? filter : "all");

  // Ounces are the default measure; the toggle switches the steps to millilitres.
  const [oz, setOz] = useState(true);
  const [listOpen, setListOpen] = useState(false);
  // A category picked in the playground's rail opens the recipe book for that
  // category, in the playground's own place rather than as a full-screen layer.
  // It is the playground's own screen, so it starts open.
  const [allDrinksOpen, setAllDrinksOpen] = useState(true);
  const [favoriteDrinkIds, setFavoriteDrinkIds] = useState<string[]>([]);
  const [pinnedCustomDrinkIds, setPinnedCustomDrinkIds] = useState<string[]>([]);
  // Recipes from the Recipes page, pinned to the side menu from the plus button.
  const [pinnedRecipeIds, setPinnedRecipeIds] = useState<string[]>([]);
  const [customDrinkToUnpin, setCustomDrinkToUnpin] = useState<CommunityMadeDrink | null>(null);
  // A recipe pinned to the side menu, waiting for a yes before it comes off.
  const [recipeToUnpin, setRecipeToUnpin] = useState<{ id: string; name: string } | null>(null);
  const [communityOpen, setCommunityOpen] = useState(false);
  // A drink opened from Community goes back there, not to the recipe book.
  const [openedFromCommunity, setOpenedFromCommunity] = useState(false);
  // A drink opened from the recipe book goes back to the book.
  const [openedFromBook, setOpenedFromBook] = useState(false);
  // The profile sits on the Community screen, to the right of its heading.
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileName, setProfileName] = useState("Guest");
  const [profileEditing, setProfileEditing] = useState(false);
  const [profileDraft, setProfileDraft] = useState("");
  const [communityExiting, setCommunityExiting] = useState(false);
  const [communityMadeDrinks, setCommunityMadeDrinks] = useState<CommunityMadeDrink[]>([]);
  const [personalMadeDrinks, setPersonalMadeDrinks] = useState<CommunityMadeDrink[]>([]);
  // Drinks taken from other people's shared mixes, kept apart from your own saves.
  const [downloadedDrinks, setDownloadedDrinks] = useState<CommunityMadeDrink[]>([]);
  // Hearts are kept per drink id in this browser, and stand in for the community's
  // vote count until there is a server to hold it.
  const [likedDrinks, setLikedDrinks] = useState<string[]>([]);
  // The board can be read two ways: the community's favourites, or what arrived last.
  const [newCategoryName, setNewCategoryName] = useState("");
  const [communitySort, setCommunitySort] = useState<"loved" | "downloaded" | "recent">("loved");
  // How many of the ranked drinks the board holds. It starts at ten and grows by ten
  // only when “Show 10 more” is tapped, so a hundred drinks cost nothing until asked for.
  const [communityShown, setCommunityShown] = useState(10);
  const showMoreCommunityDrinks = () => setCommunityShown((count) => count + 10);
  // A new ranking starts again from the top ten, or the board would open scrolled away.
  const chooseCommunitySort = (sort: "loved" | "downloaded" | "recent") => {
    setCommunitySort(sort);
    setCommunityShown(10);
  };
  // A tap anywhere off the profile puts it away, the way a panel should behave.
  useEffect(() => {
    if (!profileOpen) return;
    const onOutside = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      // A control that its own click removed is still part of the panel.
      if (!target.isConnected) return;
      if (target.closest(".profile-page") || target.closest(".profile-button")) return;
      setProfileOpen(false);
      setProfileEditing(false);
    };
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("click", onOutside);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("click", onOutside);
    };
  }, [profileOpen]);
  const [selectedMadeDrink, setSelectedMadeDrink] = useState<CommunityMadeDrink | null>(null);
  // A made drink lives in app state, not the address, so the back gesture has no URL to
  // step back to. It closes the drink and returns to the screen it came from.
  useEffect(() => {
    if (!selectedMadeDrink) return;
    const onBack = () => {
      setSelectedMadeDrink(null);
      if (openedFromCommunity) {
        setOpenedFromCommunity(false);
        chooseFilter("comm");
      }
    };
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, [selectedMadeDrink, openedFromCommunity]);
  const customRecipe = useMemo(
    () => selectedMadeDrink ? savedDrinkToRecipe(selectedMadeDrink) : null,
    [selectedMadeDrink],
  );
  // Exactly one screen shows at a time, and the rail marks that one: the playground,
  // the Recipes book, or Community. Everything else is a recipe inside them.
  const showingCommunity = communityOpen;
  const showingBook = !communityOpen && allDrinksOpen;
  // Leaving Community runs its exit animation before it unmounts; until then neither
  // screen is really open, and the recipe behind them must not paint in that gap.
  const inTransition = communityLeaving || bookExiting || bookHandingOver;
  const customOpen = showsPlayground(drinkId) && !selectedMadeDrink && !communityOpen && !allDrinksOpen && !inTransition;
  // A drink is open: the rail's recipes icon leads back to the book you picked it from.
  const recipeOpen = !customOpen && !showingBook && !showingCommunity && !inTransition;
  const [sideOpen, setSideOpen] = useState(false);
  const [pinPickerOpen, setPinPickerOpen] = useState(false);
  // The search beside the picker's heading, which narrows the drinks it lists.
  const [pinSearch, setPinSearch] = useState("");
  // A tap outside the picker puts it away, the same as a tap on its × .
  useEffect(() => {
    if (!pinPickerOpen) return;
    const onOutside = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      // The picker itself and its own plus button are not "outside".
      if (target.closest(".custom-pin-picker") || target.closest(".sidebar-add-custom")) return;
      setPinPickerOpen(false);
    };
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("click", onOutside);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("click", onOutside);
    };
  }, [pinPickerOpen]);
  const [min, setMin] = useState(true);
  const [access, setAccess] = useState<Access>({ unlocked: false, owned: [] });
  // The Seasonal category follows the calendar. A resume checks the date again, so a
  // new window swaps the ten drinks without a restart.
  const [seasonalNow, setSeasonalNow] = useState(() => new Date());
  const [pay, setPay] = useState<PayMode | null>(null);
  const [processing, setProcessing] = useState(false);
  const payButton = useRef<HTMLButtonElement>(null);
  const payTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shortcutPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressShortcutClick = useRef(false);
  const communityCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bookCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [playgroundExiting, setPlaygroundExiting] = useState(false);
  const playgroundCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Every screen leaves the same way: fade out for one beat, then the next one fades in.
  const leavePlayground = useCallback((then: () => void) => {
    setPlaygroundExiting(true);
    if (playgroundCloseTimer.current) window.clearTimeout(playgroundCloseTimer.current);
    playgroundCloseTimer.current = setTimeout(() => {
      setPlaygroundExiting(false);
      playgroundCloseTimer.current = null;
      then();
    }, 180);
  }, []);
  const closeAllDrinks = useCallback(() => {
    setAllDrinksOpen(false);
    onHome();
  }, [onHome]);
  // The drink the rail's back arrow leads back to, so the book opens on its own row.
  const bookReturnId = useRef<string | null>(null);
  useEffect(() => {
    const wanted = bookReturnId.current;
    if (!showingBook || !wanted) return;
    bookReturnId.current = null;
    // One frame later the book has drawn its rows and can be scrolled to the drink.
    const frame = requestAnimationFrame(() => {
      const row = Array.from(document.querySelectorAll<HTMLElement>(".all-drink-entry")).find(
        (entry) => entry.getAttribute("data-recipe-id") === wanted,
      );
      row?.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, [showingBook]);
  const returnToBook = () => {
    bookReturnId.current = selectedMadeDrink ? `custom-${selectedMadeDrink.id}` : recipe.id;
    setOpenedFromCommunity(false);
    setAllDrinksOpen(true);
    onHome();
  };
  // The rail's Community chip turns into an arrow while a community drink is open.
  const returnToCommunity = () => {
    setOpenedFromCommunity(false);
    chooseFilter("comm");
  };
  const saveProfileName = () => {
    const name = profileDraft.trim() || "Guest";
    setProfileName(name);
    setProfileEditing(false);
    try {
      localStorage.setItem("pourProfileName", name);
    } catch {
      // The name still holds for this visit without storage.
    }
  };

  const closeCommunity = useCallback(() => {
    if (communityCloseTimer.current) return;
    setCommunityExiting(true);
    setCommunityLeaving(true);
    setOwnFilter((current) => (current === "comm" ? "all" : current));
    if (filter === "comm") onFilter("all");
    communityCloseTimer.current = setTimeout(() => {
      setCommunityOpen(false);
      setCommunityExiting(false);
      setCommunityLeaving(false);
      communityCloseTimer.current = null;
    }, 240);
  }, [filter, onFilter]);

  // The app opens on the Recipes book, whatever screen it was left on. The phone keeps
  // the page alive, so a long absence puts the book in front again. A short absence
  // keeps your place, so a share sheet or a call does not lose a drink.
  const AWAY_BEFORE_RESET = 5 * 60 * 1000;
  const hiddenAtRef = useRef<number | null>(null);
  const drinkListRef = useRef<HTMLDivElement | null>(null);
  // True while the builder holds a drink: the start rule must not throw it away.
  const buildingRef = useRef(false);
  const noteBuilding = useCallback((building: boolean) => {
    buildingRef.current = building;
  }, []);
  const resetToRecipesRef = useRef<() => void>(() => {});

  // Saved choices live in the browser, so read them once the page is running there.
  useEffect(() => {
    try {
      if (localStorage.getItem("pourMin") === "1") setMin(true);
      const storedName = localStorage.getItem("pourProfileName");
      if (storedName) setProfileName(storedName);
      const owned: unknown = JSON.parse(localStorage.getItem("pourOwned") ?? "[]");
      const communityMade: unknown = JSON.parse(localStorage.getItem("pourCommunityMade") ?? "[]");
      const personalMade: unknown = JSON.parse(localStorage.getItem("pourPersonalMade") ?? "[]");
      const downloaded: unknown = JSON.parse(localStorage.getItem("pourDownloaded") ?? "[]");
      const liked: unknown = JSON.parse(localStorage.getItem("pourLiked") ?? "[]");
      const favorites: unknown = JSON.parse(localStorage.getItem("pourFavorites") ?? "[]");
      const pinnedCustom: unknown = JSON.parse(localStorage.getItem("pourPinnedCustom") ?? "[]");
      const pinnedRecipes: unknown = JSON.parse(localStorage.getItem("pourPinnedRecipes") ?? "[]");
      const storedCategories: unknown = JSON.parse(localStorage.getItem("pourCategories") ?? "[]");
      const storedHidden: unknown = JSON.parse(localStorage.getItem("pourHiddenCategories") ?? "[]");
      const storedRemoved: unknown = JSON.parse(localStorage.getItem("pourRemovedDrinks") ?? "[]");
      // Demo purchases are simulated and kept in this browser only.
      setAccess({
        unlocked: localStorage.getItem("pourPlus") === "1",
        owned: Array.isArray(owned) ? owned.filter((x): x is string => typeof x === "string") : [],
      });
      if (Array.isArray(pinnedRecipes)) {
        const known = new Set(RECIPES.map((entry) => entry.id));
        setPinnedRecipeIds(pinnedRecipes.filter((x): x is string => typeof x === "string" && known.has(x)));
      }
      if (Array.isArray(favorites)) {
        const validRecipeIds = new Set(RECIPES.map((entry) => entry.id));
        setFavoriteDrinkIds(favorites.filter((id): id is string => typeof id === "string" && validRecipeIds.has(id)));
      }
      if (Array.isArray(pinnedCustom)) {
        setPinnedCustomDrinkIds(pinnedCustom.filter((id): id is string => typeof id === "string"));
      }
      if (Array.isArray(storedRemoved)) {
        setRemovedRecipeIds(
          storedRemoved.filter((id): id is string => typeof id === "string" && !KEPT_RECIPE_IDS.has(id)),
        );
      }
      if (Array.isArray(storedHidden)) {
        setHiddenCategories(storedHidden.filter((id): id is string => typeof id === "string"));
      }
      if (Array.isArray(storedCategories)) {
        setCustomCategories(storedCategories.filter((entry): entry is CustomCategory => {
          const category = entry as CustomCategory;
          return Boolean(category) && typeof category.id === "string" && typeof category.label === "string" && Array.isArray(category.members);
        }));
      }
      if (Array.isArray(communityMade)) {
        setCommunityMadeDrinks(communityMade.filter((entry): entry is CommunityMadeDrink => {
          if (!entry || typeof entry !== "object") return false;
          const drink = entry as Partial<CommunityMadeDrink>;
          return typeof drink.id === "string" && typeof drink.name === "string" &&
            typeof drink.totalOz === "number" && typeof drink.glass === "string" &&
            (drink.method === "shake" || drink.method === "stir") && Array.isArray(drink.ingredients);
        }));
      }
      if (Array.isArray(liked)) {
        setLikedDrinks(liked.filter((id): id is string => typeof id === "string"));
      }
      if (Array.isArray(downloaded)) {
        setDownloadedDrinks(downloaded.filter((entry): entry is CommunityMadeDrink => {
          if (!entry || typeof entry !== "object") return false;
          const drink = entry as Partial<CommunityMadeDrink>;
          return typeof drink.id === "string" && typeof drink.name === "string" &&
            typeof drink.totalOz === "number" && typeof drink.glass === "string" &&
            (drink.method === "shake" || drink.method === "stir") && Array.isArray(drink.ingredients);
        }));
      }
      if (Array.isArray(personalMade)) {
        setPersonalMadeDrinks(personalMade.filter((entry): entry is CommunityMadeDrink => {
          if (!entry || typeof entry !== "object") return false;
          const drink = entry as Partial<CommunityMadeDrink>;
          return typeof drink.id === "string" && typeof drink.name === "string" &&
            typeof drink.totalOz === "number" && typeof drink.glass === "string" &&
            (drink.method === "shake" || drink.method === "stir") && Array.isArray(drink.ingredients);
        }));
      }
    } catch {
      // Storage unavailable: start with nothing unlocked.
    }
  }, []);

  // Moving to another address drops any saved-drink view, so backing out shows the playground.
  useEffect(() => {
    setSelectedMadeDrink(null);
  }, [drinkId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setSideOpen(false);
      setListOpen(false);
      setCustomDrinkToUnpin(null);
      if (allDrinksOpen) closeAllDrinks();
      if (document.querySelector(".community-screen")) closeCommunity();
      setPay(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [allDrinksOpen, closeAllDrinks, closeCommunity]);

  useEffect(() => {
    if (!listOpen) return;
    const onOutsidePointer = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(".list-flyout:not(.closed), .filters")) return;
      setListOpen(false);
    };
    document.addEventListener("pointerdown", onOutsidePointer);
    return () => document.removeEventListener("pointerdown", onOutsidePointer);
  }, [listOpen]);

  useEffect(() => {
    if (pay) payButton.current?.focus();
  }, [pay]);

  useEffect(
    () => () => {
      if (payTimer.current) clearTimeout(payTimer.current);
      if (communityCloseTimer.current) clearTimeout(communityCloseTimer.current);
    },
    [],
  );

  const store = (key: string, value: string | null) => {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      // Storage unavailable: the choice lasts for this visit only.
    }
  };

  const toggleFavoriteDrink = (id: string) => {
    setFavoriteDrinkIds((current) => {
      const next = current.includes(id) ? current.filter((favoriteId) => favoriteId !== id) : [...current, id];
      store("pourFavorites", JSON.stringify(next));
      return next;
    });
  };

  const togglePinnedRecipe = (id: string) => {
    setPinnedRecipeIds((current) => {
      const next = current.includes(id) ? current.filter((pinnedId) => pinnedId !== id) : [...current, id];
      store("pourPinnedRecipes", JSON.stringify(next));
      return next;
    });
  };

  const togglePinnedCustomDrink = (id: string) => {
    setPinnedCustomDrinkIds((current) => {
      const next = current.includes(id) ? current.filter((pinnedId) => pinnedId !== id) : [...current, id];
      store("pourPinnedCustom", JSON.stringify(next));
      return next;
    });
  };

  const requestPinnedCustomDrinkChange = (drink: CommunityMadeDrink) => {
    if (pinnedCustomDrinkIds.includes(drink.id)) {
      setCustomDrinkToUnpin(drink);
      return;
    }
    togglePinnedCustomDrink(drink.id);
  };

  const confirmUnpinRecipe = () => {
    if (!recipeToUnpin) return;
    togglePinnedRecipe(recipeToUnpin.id);
    setRecipeToUnpin(null);
  };

  const confirmUnpinCustomDrink = () => {
    if (!customDrinkToUnpin) return;
    togglePinnedCustomDrink(customDrinkToUnpin.id);
    setCustomDrinkToUnpin(null);
  };

  const cancelShortcutLongPress = () => {
    if (shortcutPressTimer.current) {
      clearTimeout(shortcutPressTimer.current);
      shortcutPressTimer.current = null;
    }
    if (suppressShortcutClick.current) {
      window.setTimeout(() => { suppressShortcutClick.current = false; }, 180);
    }
  };

  const startShortcutLongPress = (remove: () => void) => {
    if (shortcutPressTimer.current) clearTimeout(shortcutPressTimer.current);
    suppressShortcutClick.current = false;
    shortcutPressTimer.current = setTimeout(() => {
      shortcutPressTimer.current = null;
      suppressShortcutClick.current = true;
      remove();
      window.setTimeout(() => { suppressShortcutClick.current = false; }, 1200);
    }, 600);
  };

  const handleShortcutClick = (open: () => void) => {
    if (suppressShortcutClick.current) {
      suppressShortcutClick.current = false;
      return;
    }
    open();
  };

  const shareCustomDrink = (drink: CommunityMadeDrink) => {
    setCommunityMadeDrinks((current) => {
      const next = [{ ...drink, by: drink.by ?? "You" }, ...current];
      try {
        localStorage.setItem("pourCommunityMade", JSON.stringify(next));
      } catch {
        // Keep the shared drink visible for this visit if storage is unavailable.
      }
      return next;
    });
  };

  const removeSharedDrink = (id: string) => {
    setCommunityMadeDrinks((current) => {
      const next = current.filter((entry) => entry.id !== id);
      try {
        localStorage.setItem("pourCommunityMade", JSON.stringify(next));
      } catch {
        // Nothing to persist if storage is unavailable.
      }
      return next;
    });
  };

  // Only what you shared can be taken back; house recipes and other people's mixes stay.
  const mySharedDrinks = communityMadeDrinks.filter((drink) => (drink.by ?? "You") === "You");

  const toggleLikedDrink = (id: string) => {
    setLikedDrinks((current) => {
      const next = current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id];
      try {
        localStorage.setItem("pourLiked", JSON.stringify(next));
      } catch {
        // Keep the heart for this visit if storage is unavailable.
      }
      return next;
    });
  };

  // Keep someone else's shared mix on your own shelf, under its own name.
  const downloadCommunityDrink = (drink: CommunityMadeDrink) => {
    setDownloadedDrinks((current) => {
      if (current.some((entry) => entry.id === drink.id)) return current;
      const next = [drink, ...current];
      try {
        localStorage.setItem("pourDownloaded", JSON.stringify(next));
      } catch {
        // Keep it on the shelf for this visit if storage is unavailable.
      }
      return next;
    });
  };

  const removeDownloadedDrink = (id: string) => {
    setDownloadedDrinks((current) => {
      const next = current.filter((entry) => entry.id !== id);
      try {
        localStorage.setItem("pourDownloaded", JSON.stringify(next));
      } catch {
        // Nothing to persist if storage is unavailable.
      }
      return next;
    });
  };

  const savePersonalDrink = (drink: CommunityMadeDrink) => {
    setPersonalMadeDrinks((current) => {
      const next = [drink, ...current];
      try {
        localStorage.setItem("pourPersonalMade", JSON.stringify(next));
      } catch {
        // Keep the saved drink visible for this visit if storage is unavailable.
      }
      return next;
    });
  };

  const removePersonalDrink = (id: string) => {
    setPersonalMadeDrinks((current) => {
      const next = current.filter((entry) => entry.id !== id);
      try {
        localStorage.setItem("pourPersonalMade", JSON.stringify(next));
      } catch {
        // Nothing to persist if storage is unavailable.
      }
      return next;
    });
  };

  const openPay = (mode: PayMode) => {
    setProcessing(false);
    setPay(mode);
  };

  const confirmPay = () => {
    const mode = pay;
    // Simulated checkout: no billing provider, purchases are stored locally.
    const id = recipe.id;
    setProcessing(true);
    payTimer.current = setTimeout(() => {
      setAccess((a) => {
        if (mode === "sub") {
          store("pourPlus", "1");
          return { ...a, unlocked: true };
        }
        if (a.owned.includes(id)) return a;
        const owned = [...a.owned, id];
        store("pourOwned", JSON.stringify(owned));
        return { ...a, owned };
      });
      setPay(null);
      setProcessing(false);
    }, 1200);
  };

  const relock = () => {
    store("pourPlus", null);
    store("pourOwned", null);
    setAccess({ unlocked: false, owned: [] });
    setSelectedMadeDrink(null);
    setOwnFilter((current) => (current === "boozy" ? "all" : current));
    if (filter === "boozy") onFilter("all");
    setSideOpen(false);
  };

  // Categories you keep yourself. They live in this browser, like the other shelves.
  const allFilters = useMemo<FilterOption[]>(
    () => [
      ...FILTERS.filter((option) => !hiddenCategories.includes(option.id)),
      ...customCategories.map((category) => ({ id: category.id, label: category.label, paid: false })),
    ],
    [customCategories, hiddenCategories],
  );
  // Taking a drink off the list: it leaves the book, the rail's flyout and any favourites,
  // and stays off until it is put back by clearing this browser's save.
  const removeRecipe = (id: string) => {
    // The drinks the free app comes with, and the open season's drinks, stay put.
    if (KEPT_RECIPE_IDS.has(id)) return;
    if (personalMadeDrinks.some((drink) => drink.id === id)) {
      removePersonalDrink(id);
    }
    const next = removedRecipeIds.includes(id) ? removedRecipeIds : [...removedRecipeIds, id];
    setRemovedRecipeIds(next);
    store("pourRemovedDrinks", JSON.stringify(next));
    if (favoriteDrinkIds.includes(id)) toggleFavoriteDrink(id);
    // The filters you made forget it too.
    storeCategories(customCategories.map((category) => (
      category.members.includes(id) ? { ...category, members: category.members.filter((member) => member !== id) } : category
    )));
  };
  const storeCategories = (next: CustomCategory[]) => {
    setCustomCategories(next);
    store("pourCategories", JSON.stringify(next));
  };
  const categoryLabel = (id: string) => allFilters.find((option) => option.id === id)?.label;
  const addDrinkToCategory = (categoryId: string, recipeId: string) => {
    storeCategories(customCategories.map((category) => (
      category.id === categoryId && !category.members.includes(recipeId)
        ? { ...category, members: [...category.members, recipeId] }
        : category
    )));
  };
  const removeDrinkFromCategory = (categoryId: string, recipeId: string) => {
    storeCategories(customCategories.map((category) => (
      category.id === categoryId
        ? { ...category, members: category.members.filter((id) => id !== recipeId) }
        : category
    )));
  };
  const createCategory = () => {
    const label = newCategoryName.trim();
    if (!label) return;
    const id = `cat-${Date.now().toString(36)}`;
    storeCategories([...customCategories, { id, label, members: [] }]);
    setNewCategoryName("");
    // A new category opens straight away, so there is somewhere to file drinks.
    setListOpen(false);
    setCommunityOpen(false);
    setAllDrinksOpen(true);
    setOwnFilter(id);
    onFilter(id);
  };
  // A category goes, and with it the drinks it held: the drinks themselves stay put.
  const storeHidden = (next: string[]) => {
    setHiddenCategories(next);
    store("pourHiddenCategories", JSON.stringify(next));
  };
  const removeCategory = (id: string) => {
    if (LOCKED_FILTERS.has(id)) return;
    // Your own category goes for good; a built-in one is only hidden, and stays out.
    if (customCategories.some((category) => category.id === id)) {
      storeCategories(customCategories.filter((category) => category.id !== id));
    } else if (!hiddenCategories.includes(id)) {
      storeHidden([...hiddenCategories, id]);
    }
    if (activeFilter === id) {
      setListOpen(false);
      setOwnFilter("all");
      setAllDrinksOpen(true);
      onFilter("all");
    }
  };

  // A fresh category starts with an empty search, so nothing looks missing.
  const chooseFilter = (id: string) => {
    setRecipeSearch("");
    const selectedFilter = allFilters.find((filterOption) => filterOption.id === id);
    // A paid or locked category opens the offer, not a list.
    if ((selectedFilter?.paid || selectedFilter?.locked) && !access.unlocked) {
      setSideOpen(false);
      setListOpen(false);
      setCommunityOpen(false);
      openPay("sub");
      return;
    }
    if (id === "comm") {
      setListOpen(false);
      // The book's own window and the page behind it fade together, so no recipe shows.
      const openCommunity = () => {
        if (communityCloseTimer.current) window.clearTimeout(communityCloseTimer.current);
        communityCloseTimer.current = null;
        setCommunityExiting(false);
        setCommunityOpen(true);
      };
      setOwnFilter(id);
      if (id !== activeFilter) onFilter(id);
      if (!allDrinksOpen) {
        openCommunity();
        return;
      }
      // Community fades in over the book while the book fades out, so the screen never
      // sits empty between the two.
      setBookExiting(true);
      setBookHandingOver(true);
      if (bookCloseTimer.current) window.clearTimeout(bookCloseTimer.current);
      // The book stays under Community until the fade is over, so nothing shows through.
      bookCloseTimer.current = setTimeout(() => {
        setAllDrinksOpen(false);
        setBookExiting(false);
        setBookHandingOver(false);
        bookCloseTimer.current = null;
      }, 340);
      openCommunity();
      return;
    }
    if (!FILTERS.some((option) => option.id === id)) {
      // A category of your own: the book shows what you have filed into it.
      setListOpen(false);
      setCommunityOpen(false);
      setAllDrinksOpen(true);
      setOwnFilter(id);
      if (id !== activeFilter) onFilter(id);
      return;
    }
    if (id === "all") {
      setListOpen(false);
      if (communityOpen) closeCommunity();
      else setCommunityOpen(false);
      setAllDrinksOpen(true);
      setOwnFilter(id);
      if (id !== activeFilter) onFilter(id);
      return;
    }
    if (allDrinksOpen) {
      // The book stays open on the category that was picked, and its own heading follows.
      setListOpen(false);
      setOwnFilter(id);
      onFilter(id);
      return;
    }
    if (customOpen) {
      leavePlayground(() => {
        setSideOpen(false);
        setListOpen(false);
        setAllDrinksOpen(true);
        setOwnFilter(id);
        onFilter(id);
        window.scrollTo(0, 0);
      });
      return;
    }
    if (id === activeFilter) {
      setListOpen((open) => !open);
      return;
    }
    setListOpen(true);
    onFilter(id);
  };

  // The phone's back step closes one open layer, the top layer first. It does not use
  // the page history, so it still works after the app is reopened on a drink.
  // The first window of a side menu category has no layer: there, back leaves the app.
  const closeDrinkRef = useRef<() => void>(() => {});
  closeDrinkRef.current = () => {
    if (selectedMadeDrink) setSelectedMadeDrink(null);
    if (openedFromCommunity || filter === "comm") {
      setOpenedFromCommunity(false);
      chooseFilter("comm");
      return;
    }
    if (openedFromBook) {
      setOpenedFromBook(false);
      setAllDrinksOpen(true);
      return;
    }
    onPick("");
  };
  // One list of every layer above a category's first window, the top one first.
  // The back step closes the first open layer here. The Recipes reset clears all of
  // them. Add a new layer here once, and both paths know it.
  type Layer = { open: boolean; close: () => void; clear?: () => void };
  const layersAbove: Layer[] = [
    {
      open: Boolean(customDrinkToUnpin || recipeToUnpin),
      close: () => {
        setCustomDrinkToUnpin(null);
        setRecipeToUnpin(null);
      },
    },
    { open: pinPickerOpen, close: () => setPinPickerOpen(false) },
    { open: Boolean(pay), close: () => setPay(null) },
    { open: profileEditing, close: () => setProfileEditing(false) },
    { open: sideOpen, close: () => setSideOpen(false) },
    {
      open: profileOpen,
      close: () => {
        setProfileOpen(false);
        setProfileEditing(false);
      },
    },
    {
      // A drink is the only layer above the three first windows.
      open: Boolean(recipeOpen || selectedMadeDrink),
      close: () => closeDrinkRef.current(),
      // The reset swaps the route in one replace, so it must not add a back step.
      clear: () => {
        setSelectedMadeDrink(null);
        setOpenedFromBook(false);
        setOpenedFromCommunity(false);
      },
    },
  ];
  const closeLayerRef = useRef<() => boolean>(() => false);
  closeLayerRef.current = () => {
    const top = layersAbove.find((layer) => layer.open);
    // The book, Community and the playground have nothing above them, so back
    // closes the app.
    if (!top) return false;
    top.close();
    return true;
  };
  // The app shell calls this on the phone's back step. True means a layer closed.
  useEffect(() => {
    const host = window as unknown as { __pourBack?: () => boolean };
    host.__pourBack = () => closeLayerRef.current();
    return () => {
      delete host.__pourBack;
    };
  }, []);

  // A long absence puts the Recipes book in front again.
  resetToRecipesRef.current = () => {
    // A drink is on the bench: keep it. A purchase in front stays too.
    if (buildingRef.current || pay) return;
    // The book is in front and nothing covers it: nothing to do.
    if (showingBook && !layersAbove.some((layer) => layer.open)) return;
    for (const layer of layersAbove) (layer.clear ?? layer.close)();
    setProcessing(false);
    setCommunityOpen(false);
    setCommunityLeaving(false);
    setCommunityExiting(false);
    setBookExiting(false);
    setBookHandingOver(false);
    setListOpen(false);
    setRecipeSearch("");
    setOwnFilter("all");
    setAllDrinksOpen(true);
    // One replace, so the address matches the book and no back step is added.
    // The drink is not in the address and the filter is the plain all drinks list.
    if (onRecipes) onRecipes();
    else {
      if (!showsPlayground(drinkId)) onHome();
      if (filter !== "all") onFilter("all");
    }
  };
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAtRef.current = Date.now();
        return;
      }
      // The app is back: check the calendar before the long-absence rule runs.
      setSeasonalNow(new Date());
      const hiddenAt = hiddenAtRef.current;
      hiddenAtRef.current = null;
      if (hiddenAt === null || Date.now() - hiddenAt < AWAY_BEFORE_RESET) return;
      resetToRecipesRef.current();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [AWAY_BEFORE_RESET]);

  // A free drink is kept in this browser the moment it is opened, so it opens again next time.
  const keepFreeDrink = (id: string) => {
    if (!access.owned.includes(id)) setAccess({ ...access, owned: [...access.owned, id] });
  };

  const choose = (id: string) => {
    setOpenedFromCommunity(communityOpen);
    setOpenedFromBook(!communityOpen && allDrinksOpen);
    const personal = personalMadeDrinks.find((item) => item.id === id);
    if (personal) {
      const isBoozy = characterOfRecipe(savedDrinkToRecipe(personal)).boozy;
      openMadeDrink(personal, !isBoozy);
      return;
    }
    const selectedRecipe = RECIPES.find((item) => item.id === id);
    // Community and Seasonal drinks ask for Pour Plus before the glass shows.
    if (selectedRecipe && !access.unlocked && needsSubscription(selectedRecipe)) {
      setCommunityOpen(false);
      setListOpen(false);
      openPay("sub");
      return;
    }
    // A free drink opens for anyone, with no one-off price asked for.
    if (selectedRecipe?.free) keepFreeDrink(id);
    setAllDrinksOpen(false);
    setSideOpen(false);
    setListOpen(false);
    if (communityCloseTimer.current) window.clearTimeout(communityCloseTimer.current);
    communityCloseTimer.current = null;
    setCommunityExiting(false);
    setCommunityOpen(false);
    setSelectedMadeDrink(null);
    store("pourMin", "1");
    setMin(true);
    if (customOpen) leavePlayground(() => onPick(id));
    else onPick(id);
    window.scrollTo(0, 0);
  };

  const openMadeDrink = (drink: CommunityMadeDrink, allowFree = false) => {
    if (!allowFree && !access.unlocked) {
      openPay("sub");
      return;
    }
    setOpenedFromCommunity(communityOpen);
    setOpenedFromBook(!communityOpen && allDrinksOpen);
    setSelectedMadeDrink(drink);
    setAllDrinksOpen(false);
    setSideOpen(false);
    if (communityOpen) closeCommunity();
    else setCommunityOpen(false);
    window.scrollTo(0, 0);
  };

  // A profile row closes the panel and opens its drink in one tap.
  const openDrinkFromProfile = (drink: CommunityMadeDrink) => {
    setProfileOpen(false);
    setProfileEditing(false);
    openMadeDrink(drink);
  };

  const pinnedCustomDrinks = personalMadeDrinks.filter((drink) => pinnedCustomDrinkIds.includes(drink.id));
  // A closed seasonal window takes its drinks out of the rail too.
  const inSeason = (recipe: Recipe) => !recipe.seasonal || isSeasonalVisible(recipe, seasonalNow);
  const pinnedRecipes = pinnedRecipeIds
    .map((id) => RECIPES.find((entry) => entry.id === id))
    .filter((entry): entry is (typeof RECIPES)[number] => Boolean(entry && inSeason(entry)));
  const railFavorites = favoriteDrinkIds
    .map((id) => RECIPES.find((entry) => entry.id === id))
    .filter((entry): entry is Recipe => Boolean(entry && inSeason(entry)));

  const subscription = pay === "sub";
  const anyPurchase = access.unlocked || access.owned.length > 0;
  // Everything the community has to offer, in one ranked list. The named recipes start
  // with a score of their own so they rank above a fresh mix; a heart moves a drink up.
  // House recipes have no share date, so they take a fixed early one and always sit
  // after anything a person has actually shared.
  const HOUSE_ADDED = Date.UTC(2024, 0, 1);
  // Shared recipes carry a `by` handle; the house's own four do not.
  const isHouseRecipe = (r: (typeof RECIPES)[number]) => !r.by;
  const communityEntries = [
    ...RECIPES.filter((r) => r.cat === "comm").map((r) => {
      const saved: CommunityMadeDrink = {
        id: r.id,
        name: r.name,
        by: r.by ?? "the Pour team",
        ingredients: r.ing.filter((item) => item.u === "ml").map((item) => ({
          id: item.n.toLowerCase().replace(/\s+/g, "-"),
          label: item.n,
          color: "#7fd1c1",
          ounces: Math.round((item.a / 29.5735) * 4) / 4,
          amount: item.a,
          unit: "oz" as const,
        })),
        totalOz: Math.round(r.ing.reduce((sum, item) => sum + (item.u === "ml" ? item.a : 0), 0) / 29.5735),
        glass: r.glass ?? "Cocktail glass",
        method: r.steps.some((step) => /\bstir/i.test(step)) ? "stir" : "shake",
      };
      // The crowd numbers are scattered by id, not by name or list position, so the
      // ranking never runs in alphabetical order.
      const keptBy = 4 + (crowdSeed(r.id, 7) % 480);
      return {
        ...saved,
        detail: isHouseRecipe(r) ? "House recipe" : `${saved.method === "shake" ? "Shaken" : "Stirred"} · ${saved.glass} · ${saved.totalOz} oz`,
        base: isHouseRecipe(r) ? 12 + (crowdSeed(r.id, 3) % 20) : crowdSeed(r.id, 3) % 90,
        keptBy,
        added: isHouseRecipe(r) ? HOUSE_ADDED : HOUSE_ADDED + RECIPES.filter((item) => item.cat === "comm").indexOf(r) * 60000,
        locked: isLocked(r, access),
        open: () => choose(r.id),
      };
    }),
    ...communityMadeDrinks.map((drink) => ({
      ...drink,
      by: drink.by ?? "a guest",
      detail: `${drink.method === "shake" ? "Shaken" : "Stirred"} · ${drink.glass} · ${drink.totalOz} oz`,
      base: crowdSeed(drink.id, 3) % 90,
      keptBy: 1 + (crowdSeed(drink.id, 7) % 60),
      // Ids are minted from Date.now(), so a shared mix sorts by when it arrived.
      added: Number(drink.id.split("-")[0]) || HOUSE_ADDED,
      locked: !access.unlocked,
      open: () => openMadeDrink(drink),
    })),
  ]
    .map((entry) => ({ ...entry, likes: entry.base + (likedDrinks.includes(entry.id) ? 1 : 0) }));
  // How many people have kept a drink on their own shelf. A drink you have downloaded
  // counts one more, so the number moves with your own shelf.
  const downloadsFor = (entry: { id: string; keptBy: number }) =>
    entry.keptBy + (downloadedDrinks.some((kept) => kept.id === entry.id) ? 1 : 0);
  // Ties fall back to the id, never the name, so nothing here sorts alphabetically.
  const communityLoved = [...communityEntries].sort((a, b) => b.likes - a.likes || a.id.localeCompare(b.id));
  const communityDownloaded = [...communityEntries].sort(
    (a, b) => downloadsFor(b) - downloadsFor(a) || a.id.localeCompare(b.id),
  );
  const communityRecent = [...communityEntries].sort((a, b) => b.added - a.added);
  // Loved ranks by hearts, Downloaded by how many kept it, Most recent by arrival; either
  // way the board shows ten at a time and the next ten come in as it scrolls.
  const communityOrdered =
    communitySort === "recent" ? communityRecent : communitySort === "downloaded" ? communityDownloaded : communityLoved;
  const communityBoard = communityOrdered.slice(0, communityShown);

  // The book holds the drinks that come with Pour, plus the drinks you save yourself.
  const bookRecipes = useMemo(
    () => [
      ...RECIPES.filter((drink) => FREE_DRINK_IDS.has(drink.id)),
      ...personalMadeDrinks.map((drink) => savedDrinkToRecipe(drink)),
    ],
    [personalMadeDrinks],
  );
  // What the drink picker lists: the book's drinks, narrowed by the search beside its heading.
  const pinQuery = pinSearch.trim().toLowerCase();
  const pickerRecipes = [...bookRecipes]
    .filter((entry) => DEFAULT_RECIPE_IDS.has(entry.id) || !removedRecipeIds.includes(entry.id))
    .filter((entry) => !pinQuery || entry.name.toLowerCase().includes(pinQuery))
    .sort((a, b) => a.name.localeCompare(b.name));
  // The Recipes book never renders paid rail screens ("comm" / "alc") or a locked
  // Boozy or Seasonal category.
  const activeOption = allFilters.find((option) => option.id === activeFilter);
  const bookFilter =
    activeFilter === "comm" || activeFilter === "alc" || (activeOption?.locked && !access.unlocked)
      ? "all"
      : activeFilter;
  // A new category or search starts the list at the top, not where the last one ended.
  useEffect(() => {
    if (drinkListRef.current) drinkListRef.current.scrollTop = 0;
  }, [bookFilter, recipeSearch, seasonalNow]);
  // A category you made holds the drinks you filed into it, in the order you filed them.
  const customCategory = customCategories.find((category) => category.id === bookFilter);
  // The book's heading is the category it is showing, except that its own drink category
  // reads Recipes: the row's chip and the rail keep the plainer All drinks.
  // The drinks in the open category, before the search box narrows them.
  const listedRecipes = useMemo(() => {
    const isVisible = (id: string) => KEPT_RECIPE_IDS.has(id) || !removedRecipeIds.includes(id);
    if (customCategory) {
      return bookRecipes.filter((item) => customCategory.members.includes(item.id) && isVisible(item.id));
    }
    if (bookFilter === "seasonal") {
      return RECIPES.filter((item) => matchesFilter(item, "seasonal", seasonalNow) && isVisible(item.id));
    }
    if (BOOK_EMPTY_CATEGORIES.has(bookFilter)) {
      return bookRecipes.filter((item) => matchesFilter(item, bookFilter) && isVisible(item.id));
    }
    return bookRecipes.filter((item) => matchesFilter(item, bookFilter) && isVisible(item.id));
  }, [bookRecipes, customCategory, bookFilter, removedRecipeIds, seasonalNow]);
  // Healthy, Sweet and Boozy show the drinks the free app comes with first, then anything
  // else that belongs there.
  const CHARACTER_CATEGORIES = ["healthy", "sweet", "boozy"];
  const isCharacterCategory = CHARACTER_CATEGORIES.includes(bookFilter);
  const orderedRecipes = useMemo(() => {
    if (!isCharacterCategory) return listedRecipes;
    const rank = (id: string) => (DEFAULT_RECIPE_IDS.has(id) ? 0 : 1);
    return [...listedRecipes].sort((a, b) => rank(a.id) - rank(b.id) || a.name.localeCompare(b.name));
  }, [listedRecipes, isCharacterCategory]);
  const defaultCount = isCharacterCategory
    ? orderedRecipes.filter((item) => DEFAULT_RECIPE_IDS.has(item.id)).length
    : 0;
  const extraCount = isCharacterCategory
    ? orderedRecipes.filter((item) => !DEFAULT_RECIPE_IDS.has(item.id)).length
    : 0;
  const foundRecipes = useMemo(() => {
    const wanted = recipeSearch.trim().toLowerCase();
    if (!wanted) return orderedRecipes;
    return orderedRecipes.filter((item) => item.name.toLowerCase().includes(wanted));
  }, [orderedRecipes, recipeSearch]);
  // The book always calls itself Recipes: the category chips carry the choice.
  const bookHeading = "Recipes";

  const renderFilter = (f: (typeof FILTERS)[number], rail = false) => {
    // Community and Recipes are screens, so their chips stay pressed while that
    // screen shows; the other categories follow the current filter.
    const on = f.id === "comm" ? showingCommunity : f.id === "all" ? showingBook : f.id === activeFilter && !showingCommunity && !showingBook;
    // With a drink open, the rail's own icon is a back arrow: to the book, or to
    // Community when the drink came from there.
    const backToCommunity = rail && recipeOpen && f.id === "comm" && openedFromCommunity;
    const back = backToCommunity || (rail && recipeOpen && f.id === "all" && !openedFromCommunity);
    const backLabel = backToCommunity ? "Back to Community" : "Back to the recipes";
    return (
      <button
        key={f.id}
        type="button"
        className={back ? "chip back" : "chip"}
        title={back ? backLabel : f.label}
        aria-label={back ? backLabel : f.label}
        aria-pressed={back ? false : on}
        aria-expanded={back ? false : on && (listOpen || (f.id === "all" && showingBook))}
        onClick={backToCommunity ? returnToCommunity : back ? returnToBook : () => chooseFilter(f.id)}
      >
        <span className="category-icon">
          {back ? <BackArrowIcon /> : <CategoryIcon category={f.id} />}
        </span>
        <span className="category-label">{f.label}</span>
        {f.paid ? (
          <span className="lkf">
            {" "}
            <LockIcon
              open={access.unlocked}
              size={15}
              strokeWidth={2.2}
              className={access.unlocked ? "lko" : "lkc"}
            />
          </span>
        ) : null}
      </button>
    );
  };

  return (
    <div
      className={[
        "pour",
        min ? "min" : "",
        listOpen ? "flyout-open" : "",
        inTransition ? "swapping" : "",
        showingBook || showingCommunity || customOpen || recipeOpen ? "frame-open" : "",
        recipeOpen ? "drink-open" : "",
      ].filter(Boolean).join(" ")}
    >
      <div className={sideOpen ? "scrim open" : "scrim"} onClick={() => setSideOpen(false)} />
      <div
        className={pay ? "modal open" : "modal"}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pay-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) setPay(null);
        }}
      >
        <div className="mbox">
          <h2 id="pay-title">{subscription ? "Pour Plus" : recipe.name}</h2>
          <p className="price">
            {subscription ? SUBSCRIPTION_PRICE : SINGLE_RECIPE_PRICE}{" "}
            <small>{subscription ? "per month" : "one time"}</small>
          </p>
          <p className="mmsg">
            {subscription
              ? "Unlock every alcoholic and community recipe. Cancel any time. "
              : "Keep this recipe for good. "}
            This is a demo checkout, so no real payment is taken.
          </p>
          <div className="mrow">
            <button type="button" className="chip" onClick={() => setPay(null)}>
              Not now
            </button>
            <button
              type="button"
              className="buy"
              ref={payButton}
              disabled={processing}
              onClick={confirmPay}
            >
              {processing
                ? "Processing…"
                : subscription
                  ? `Subscribe for ${SUBSCRIPTION_PRICE}/mo (demo)`
                  : `Buy for ${SINGLE_RECIPE_PRICE} (demo)`}
            </button>
          </div>
        </div>
      </div>

      {communityOpen ? (
      <div
          className={communityExiting ? "community-screen exiting" : "community-screen"}
          role="region"
          aria-labelledby="community-title"
        >
          <div className="community-menu">
            <button
              type="button"
              className={profileOpen ? "profile-button profile-button-corner active" : "profile-button profile-button-corner"}
              onClick={() => {
                setProfileOpen((open) => !open);
                setProfileEditing(false);
              }}
              aria-expanded={profileOpen}
              aria-controls="profile-panel"
              aria-label={profileOpen ? "Minimise your profile" : "Open your profile"}
              title={profileOpen ? "Minimise your profile" : "Your profile"}
            >
              <UserIcon />
            </button>
            <header className="community-heading">
              <p>Pour</p>
              <h1 id="community-title">Community recipes</h1>
              <span>Drinks shared by the community</span>
            </header>
            {profileOpen ? (
              <div className="profile-page" id="profile-panel" role="region" aria-labelledby="profile-title">
                <header className="profile-head">
                  <div className="profile-avatar" aria-hidden="true">{profileName.slice(0, 1).toUpperCase()}</div>
                  <div className="profile-head-copy">
                    <p>Your profile</p>
                    <h2 id="profile-title">{profileName}</h2>
                    <span>{access.unlocked ? "Pour Club member" : "Free guest · pours and saves in this browser"}</span>
                  </div>
                </header>

                {profileEditing ? (
                  <div className="profile-edit">
                    <label htmlFor="profile-name">Display name</label>
                    <input
                      id="profile-name"
                      className="profile-name-input"
                      value={profileDraft}
                      maxLength={24}
                      onChange={(event) => setProfileDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") saveProfileName();
                      }}
                    />
                    <div className="profile-actions">
                      <button type="button" className="profile-save" onClick={saveProfileName}>Save name</button>
                      <button type="button" className="profile-cancel" onClick={() => setProfileEditing(false)}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="profile-edit-button"
                    onClick={() => {
                      setProfileDraft(profileName);
                      setProfileEditing(true);
                    }}
                  >
                    Edit name
                  </button>
                )}

                <section className="profile-section" aria-labelledby="profile-stats-title">
                  <h3 id="profile-stats-title">Your pours</h3>
                  <dl className="profile-stats">
                    <div><dt>Saved drinks</dt><dd>{personalMadeDrinks.length}</dd></div>
                    <div><dt>Downloaded</dt><dd>{downloadedDrinks.length}</dd></div>
                    <div><dt>Shared</dt><dd>{communityMadeDrinks.length}</dd></div>
                    <div><dt>Liked</dt><dd>{likedDrinks.length}</dd></div>
                  </dl>
                </section>

                <section className="profile-section" aria-labelledby="profile-saved-title">
                  <h3 id="profile-saved-title">Saved drinks</h3>
                  <p className="community-section-note">The mixes you saved in the Pour Playground, kept here to make again or remove.</p>
                  {personalMadeDrinks.length > 0 ? (
                    <ul className="profile-shelf-list">
                      {personalMadeDrinks.map((drink) => (
                        <li key={drink.id} className="profile-shelf-item">
                          <button type="button" className="profile-shelf-row" onClick={() => openDrinkFromProfile(drink)}>
                            <strong>{drink.name}</strong>
                            <small>{drink.method === "shake" ? "Shaken" : "Stirred"} · {drink.glass} · {drink.totalOz} oz</small>
                            <span className="profile-shelf-ingredients">{savedIngredientSummary(drink)}</span>
                          </button>
                          <button
                            type="button"
                            className="download-drink profile-shelf-remove"
                            aria-label={`Remove ${drink.name} from saved drinks`}
                            title="Remove from saved drinks"
                            onClick={() => removePersonalDrink(drink.id)}
                          >
                            <TrashIcon />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="community-empty">No saved drinks yet. Build one in the playground and choose “Save to my drinks”.</p>
                  )}
                </section>

                <section className="profile-section" aria-labelledby="profile-downloaded-title">
                  <h3 id="profile-downloaded-title">Downloaded drinks</h3>
                  <p className="community-section-note">Mixes you kept from the community. Open one to make it, or remove it.</p>
                  {downloadedDrinks.length > 0 ? (
                    <ul className="profile-shelf-list profile-downloaded-list">
                      {downloadedDrinks.map((drink) => (
                        <li key={drink.id} className="profile-shelf-item">
                          <button type="button" className="profile-shelf-row" onClick={() => openDrinkFromProfile(drink)}>
                            <strong>{drink.name}</strong>
                            <small>{drink.method === "shake" ? "Shaken" : "Stirred"} · {drink.glass} · {drink.totalOz} oz{drink.by ? ` · Shared by ${drink.by}` : ""}</small>
                            <span className="profile-shelf-ingredients">{savedIngredientSummary(drink)}</span>
                          </button>
                          <button
                            type="button"
                            className="download-drink profile-shelf-remove"
                            aria-label={`Remove ${drink.name} from downloaded drinks`}
                            title="Remove from downloaded drinks"
                            onClick={() => removeDownloadedDrink(drink.id)}
                          >
                            <TrashIcon />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="community-empty">Nothing downloaded yet. Tap the download icon on a top rated drink to keep it here.</p>
                  )}
                </section>

                <section className="profile-section" aria-labelledby="profile-shared-title">
                  <h3 id="profile-shared-title">Your shared drinks</h3>
                  <p className="community-section-note">Mixes you put into the community. Remove one to take it out of the shared list.</p>
                  {mySharedDrinks.length > 0 ? (
                    <ul className="profile-shelf-list">
                      {mySharedDrinks.map((drink) => (
                        <li key={drink.id} className="profile-shelf-item">
                          <button type="button" className="profile-shelf-row" onClick={() => openDrinkFromProfile(drink)}>
                            <strong>{drink.name}</strong>
                            <small>{drink.method === "shake" ? "Shaken" : "Stirred"} · {drink.glass} · {drink.totalOz} oz</small>
                            <span className="profile-shelf-ingredients">{savedIngredientSummary(drink)}</span>
                          </button>
                          <button
                            type="button"
                            className="download-drink profile-shelf-remove"
                            aria-label={`Remove ${drink.name} from the community`}
                            title="Remove from the community"
                            onClick={() => removeSharedDrink(drink.id)}
                          >
                            <TrashIcon />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="community-empty">You haven't shared a mix yet. Build one in the playground and choose “Share with the community”.</p>
                  )}
                </section>

                <button
                  type="button"
                  className="profile-done"
                  onClick={() => {
                    setProfileOpen(false);
                    setProfileEditing(false);
                  }}
                >
                  Done
                </button>
              </div>
            ) : null}

            <section className="community-top-rated" aria-labelledby="community-top-title">
              <h2 id="community-top-title">
                {communitySort === "recent" ? "Most recent" : communitySort === "downloaded" ? "Most downloaded" : "Most loved"}
              </h2>
              <div className="community-sort" role="group" aria-label="Sort the community drinks">
                <button
                  type="button"
                  className="community-sort-chip"
                  aria-pressed={communitySort === "loved"}
                  onClick={() => chooseCommunitySort("loved")}
                >
                  Most loved
                </button>
                <button
                  type="button"
                  className="community-sort-chip"
                  aria-pressed={communitySort === "downloaded"}
                  onClick={() => chooseCommunitySort("downloaded")}
                >
                  Most downloaded
                </button>
                <button
                  type="button"
                  className="community-sort-chip"
                  aria-pressed={communitySort === "recent"}
                  onClick={() => chooseCommunitySort("recent")}
                >
                  Most recent
                </button>
              </div>
              <p className="community-section-note">
                {communitySort === "recent"
                  ? "What the community shared last, newest first."
                  : communitySort === "downloaded"
                    ? "The drinks people kept on their own shelf the most."
                    : "The drinks the community loves most, most hearts first."}
              </p>
              <div className="community-recipes">
                {communityBoard.map((entry, index) => {
                  const liked = likedDrinks.includes(entry.id);
                  const downloaded = downloadedDrinks.some((kept) => kept.id === entry.id);
                  return (
                    <div key={entry.id} className="community-made-row community-top-row">
                      <button
                        type="button"
                        className="community-recipe community-top-recipe"
                        aria-pressed={entry.id === recipe.id}
                        onClick={entry.open}
                      >
                        <span className="community-rank" aria-hidden="true">{index + 1}</span>
                        <span className="community-recipe-copy">
                          <strong>{entry.name}</strong>
                          <small>Shared by {entry.by} · {entry.detail}</small>
                        </span>
                        {entry.locked ? <LockIcon /> : null}
                      </button>
                      <div className="community-row-actions">
                        <button
                          type="button"
                          className={liked ? "like-drink liked" : "like-drink"}
                          aria-pressed={liked}
                          aria-label={liked ? `Unlike ${entry.name}` : `Like ${entry.name}`}
                          title={liked ? "You like this" : "Like this drink"}
                          onClick={() => toggleLikedDrink(entry.id)}
                        >
                          <HeartIcon filled={liked} />
                          <span>{entry.likes}</span>
                        </button>
                        <button
                          type="button"
                          className={downloaded ? "download-drink selected" : "download-drink"}
                          aria-pressed={downloaded}
                          aria-label={downloaded ? `Remove ${entry.name} from downloaded drinks` : `Download ${entry.name}`}
                          title={downloaded ? "On your shelf" : "Download to your shelf"}
                          onClick={() => (downloaded ? removeDownloadedDrink(entry.id) : downloadCommunityDrink(entry))}
                        >
                          <DownloadIcon />
                          <span>{downloadsFor(entry)}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
                {/* The last row of the board, so it comes into view only at the end
                    of the drinks the board holds now. */}
                {communityOrdered.length > communityShown ? (
                  <button type="button" className="community-more" onClick={showMoreCommunityDrinks}>
                    Show {Math.min(10, communityOrdered.length - communityShown)} more
                  </button>
                ) : null}
              </div>
            </section>
          </div>
        </div>
      ) : null}

      {allDrinksOpen ? (
        // Same window as the playground: same frame, heading, back button and list
        // look, sitting in the playground's place instead of covering the page.
        <div className={bookExiting ? "all-drinks-inline exiting" : "all-drinks-inline"}>
          <div className="custom-screen">
          <div className="custom-menu">
            <header className="custom-heading">
              <p>Pour</p>
              <h1 id="all-drinks-title">{bookHeading}</h1>
              <span>
                {bookFilter === "seasonal"
                  ? `${seasonalPeriodAt(seasonalNow)?.label ?? "Seasonal"} drinks.`
                  : "Choose a category, then pick a recipe to make."}
              </span>
            </header>
            <form
              className="recipe-search"
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                // Enter opens the one drink it found, so the box works on its own.
                const only = foundRecipes.length === 1 ? foundRecipes[0] : null;
                if (only) choose(only.id);
              }}
            >
              <SearchIcon />
              <input
                type="search"
                aria-label="Search drinks by name"
                placeholder="Search drinks by name"
                value={recipeSearch}
                onChange={(event) => setRecipeSearch(event.target.value)}
              />
              {recipeSearch ? (
                <button
                  type="button"
                  className="recipe-search-clear"
                  aria-label="Clear the search"
                  onClick={() => setRecipeSearch("")}
                >
                  <RemoveIcon />
                </button>
              ) : null}
            </form>
            <div className="all-drinks-filters" role="group" aria-label="Drink categories">
              {allFilters.filter((f) => !f.paid).map((f) => {
                const on = f.id === "all" ? bookFilter === "all" : f.id === bookFilter;
                const mine = !f.builtin;
                const count = mine ? customCategories.find((c) => c.id === f.id)?.members.length ?? 0 : 0;
                return (
                  <div key={f.id} className={mine ? "category-chip-wrap mine" : "category-chip-wrap"}>
                    <button
                      type="button"
                      className="chip"
                      aria-label={f.label}
                      title={
                        f.locked && !access.unlocked ? `${f.label} · Pour Plus required` : f.label
                      }
                      aria-pressed={on}
                      onClick={() => chooseFilter(f.id)}
                    >
                      <span className="category-icon"><CategoryIcon category={f.id} /></span>
                      <span className="category-label">{f.label}</span>
                      {f.locked ? (
                        <span className="lkf">
                          <LockIcon
                            open={access.unlocked}
                            size={15}
                            strokeWidth={2.2}
                            className={access.unlocked ? "lko" : "lkc"}
                          />
                        </span>
                      ) : null}
                      {mine ? <span className="category-count">{count}</span> : null}
                    </button>
                    {LOCKED_FILTERS.has(f.id) ? null : (
                      <button
                        type="button"
                        className="category-remove"
                        aria-label={`Remove the ${f.label} category`}
                        title={mine ? `Remove ${f.label}` : `Hides ${f.label} from this book`}
                        onClick={() => removeCategory(f.id)}
                      >
                        <RemoveIcon />
                      </button>
                    )}
                  </div>
                );
              })}
              <form
                className="category-new"
                onSubmit={(event) => {
                  event.preventDefault();
                  createCategory();
                }}
              >
                <input
                  type="text"
                  aria-label="New category name"
                  placeholder="New category"
                  maxLength={28}
                  value={newCategoryName}
                  onChange={(event) => setNewCategoryName(event.target.value)}
                />
                <button type="submit" className="category-add" disabled={!newCategoryName.trim()} aria-label="Add this category">
                  Add
                </button>
              </form>
            </div>
            {isCharacterCategory && !recipeSearch.trim() && defaultCount > 0 ? (
              <p className="category-note">
                {extraCount === 0
                  ? `The ${defaultCount} drinks that come with Pour, yours to keep.`
                  : `The ${defaultCount} drinks that come with Pour, plus ${extraCount} more you can remove.`}
              </p>
            ) : null}
            {customCategory ? (
              <p className="category-note">
                {customCategory.members.length === 0
                  ? "Nothing filed here yet. Add a drink from a category below, or from Recipes."
                  : `${customCategory.members.length} drink${customCategory.members.length === 1 ? "" : "s"} filed here.`}
              </p>
            ) : null}
            {!customCategory && !recipeSearch.trim() && foundRecipes.length === 0 ? (
              <p className="category-note">
                No drinks here yet. Make and save a drink in the Pour Playground, or add drinks later.
              </p>
            ) : null}
            {recipeSearch.trim() ? (
              <p className="category-note">
                {foundRecipes.length === 0
                  ? `No drink here matches “${recipeSearch.trim()}”.`
                  : `${foundRecipes.length} drink${foundRecipes.length === 1 ? "" : "s"} matching “${recipeSearch.trim()}”.`}
              </p>
            ) : null}
            <div className="community-recipes all-drink-recipes" ref={drinkListRef}>
              {/* Locked drinks sink, and the free app's own stay at the top of Healthy,
                  Sweet and Boozy. */}
              {[...foundRecipes]
                .sort((a, b) => Number(isLocked(a, access)) - Number(isLocked(b, access))
                  || Number(!DEFAULT_RECIPE_IDS.has(a.id)) - Number(!DEFAULT_RECIPE_IDS.has(b.id))
                  || a.name.localeCompare(b.name))
                .map((r) => {
                  const isFavorite = favoriteDrinkIds.includes(r.id);
                  return (
                  <div key={r.id} className="all-drink-entry" data-recipe-id={r.id}>
                    <button
                      type="button"
                      className="community-recipe all-drink-recipe"
                      aria-pressed={r.id === recipe.id}
                      onClick={() => choose(r.id)}
                    >
                      <span className="all-drink-glass"><DrinkGlassIcon glass={r.glass} /></span>
                      <span className="community-recipe-copy">
                        <strong>{r.name}</strong>
                        <small>{r.glass} · {drinkKind(r)}</small>
                      </span>
                      {isLocked(r, access) ? <LockIcon /> : null}
                    </button>
                    {/* The star keeps a drink in the rail's Favorites. */}
                    <div className="all-drink-actions">
                    <button
                      type="button"
                      className={isFavorite ? "drink-favorite on" : "drink-favorite"}
                      aria-pressed={isFavorite}
                      aria-label={isFavorite ? `Remove ${r.name} from favorites` : `Add ${r.name} to favorites`}
                      title={isFavorite ? "Remove from favorites" : "Add to favorites"}
                      onClick={() => toggleFavoriteDrink(r.id)}
                    >
                      <StarIcon filled={isFavorite} />
                    </button>
                    {/* Inside one of your own categories the × files the drink away; on the
                        full list the bin takes it off the list. */}
                    {customCategory ? (
                      <button
                        type="button"
                        className="category-filed"
                        aria-label={`Take ${r.name} out of ${customCategory.label}`}
                        title={`Take out of ${customCategory.label}`}
                        onClick={() => removeDrinkFromCategory(customCategory.id, r.id)}
                      >
                        <RemoveIcon />
                      </button>
                    ) : null}
                    {KEPT_RECIPE_IDS.has(r.id) ? (
                      // It comes with Pour, or with the open season, so there is nothing to remove.
                      <span className="drink-kept" aria-hidden="true" />
                    ) : (
                      <button
                        type="button"
                        className="drink-remove"
                        aria-label={`Remove ${r.name} from your drinks`}
                        title={`Remove ${r.name}`}
                        onClick={() => removeRecipe(r.id)}
                      >
                        <TrashIcon />
                      </button>
                    )}
                    </div>
                  </div>
                  );
                })}
            </div>
          </div>
          </div>
        </div>
      ) : null}


      <aside className={sideOpen ? "side open" : "side"} id="side">
        <div className="sidehead">
          <h1>Pour</h1>
        </div>
        {/* Top of the rail: the Pour Playground, the drinks game, with its glass. */}
        <button
          type="button"
          className={customOpen ? "custom-home active" : "custom-home"}
          aria-pressed={customOpen}
          title="Pour Playground"
          aria-label="Pour Playground"
          onClick={() => {
            setSideOpen(false);
            setListOpen(false);
            setPinPickerOpen(false);
            if (communityOpen) closeCommunity();
            else setCommunityOpen(false);
            setAllDrinksOpen(false);
            setOwnFilter("all");
            if (activeFilter !== "all") onFilter("all");
            onHome();
          }}
        >
          <CategoryIcon category="home" />
        </button>
        <div className="tabs filters" role="group" aria-label="Drink navigation">
          {FILTERS.filter((f) => f.id === "all").map((f) => renderFilter(f, true))}
          {FILTERS.filter((f) => f.id === "comm").map((f) => renderFilter(f, true))}
          {anyPurchase ? (
            <button type="button" className="chip end-demo" title="End demo: reset purchases" aria-label="End demo: reset purchases" onClick={relock}>
              <svg className="category-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" />
              </svg>
              <span className="lbl">End demo</span>
            </button>
          ) : null}
          {railFavorites.length > 0 ? (
            <div className="favorite-shortcuts" role="group" aria-label="Favorite drinks">
              <span className="favorite-heading">Favorites</span>
              {railFavorites.map((favorite) => {
                return (
                  <div className="favorite-shortcut" key={favorite.id}>
                    <button
                      type="button"
                      className="chip favorite-shortcut-button"
                      title={`${favorite.name} · Long-press to remove`}
                      aria-label={`Open favorite ${favorite.name}`}
                      onClick={() => handleShortcutClick(() => choose(favorite.id))}
                      onPointerDown={(event) => {
                        if (event.button === 0) startShortcutLongPress(() => toggleFavoriteDrink(favorite.id));
                      }}
                      onPointerUp={cancelShortcutLongPress}
                      onPointerLeave={cancelShortcutLongPress}
                      onPointerMove={cancelShortcutLongPress}
                      onPointerCancel={cancelShortcutLongPress}
                    >
                      <span className="favorite-shortcut-icon"><DrinkGlassIcon glass={favorite.glass} /></span>
                      <span className="favorite-name">{favorite.name}</span>
                    </button>
                    <button
                      type="button"
                      className="favorite-remove"
                      title={`Remove ${favorite.name} from favorites`}
                      aria-label={`Remove ${favorite.name} from favorites`}
                      onClick={() => toggleFavoriteDrink(favorite.id)}
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          ) : null}
          {pinnedRecipes.length > 0 ? (
            <div className="favorite-shortcuts recipe-shortcuts" role="group" aria-label="Pinned recipes">
              <span className="favorite-heading">Recipes</span>
              {pinnedRecipes.map((entry) => (
                <div className="favorite-shortcut" key={entry.id}>
                  <button
                    type="button"
                    className="chip favorite-shortcut-button"
                    title={`${entry.name} · Long-press to remove`}
                    aria-label={`Open ${entry.name}`}
                    onClick={() => handleShortcutClick(() => choose(entry.id))}
                    onPointerDown={(event) => {
                      if (event.button === 0) startShortcutLongPress(() => setRecipeToUnpin({ id: entry.id, name: entry.name }));
                    }}
                    onPointerUp={cancelShortcutLongPress}
                    onPointerLeave={cancelShortcutLongPress}
                    onPointerMove={cancelShortcutLongPress}
                    onPointerCancel={cancelShortcutLongPress}
                  >
                    <span className="favorite-shortcut-icon"><DrinkGlassIcon glass={entry.glass} /></span>
                    <span className="favorite-name">{entry.name}</span>
                  </button>
                  <button
                    type="button"
                    className="favorite-remove"
                    title={`Remove ${entry.name} from the side menu`}
                    aria-label={`Remove ${entry.name} from the side menu`}
                    onClick={() => setRecipeToUnpin({ id: entry.id, name: entry.name })}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          ) : null}
          {pinnedCustomDrinks.length > 0 ? (
            <div className="favorite-shortcuts custom-shortcuts" role="group" aria-label="Pinned custom drinks">
              <span className="favorite-heading">My drinks</span>
              {pinnedCustomDrinks.map((drink) => (
                <div className="favorite-shortcut" key={drink.id}>
                  <button
                    type="button"
                    className="chip favorite-shortcut-button"
                    title={`${drink.name} · Long-press to remove`}
                    aria-label={`Open custom drink ${drink.name}`}
                    onClick={() => handleShortcutClick(() => openMadeDrink(drink))}
                    onPointerDown={(event) => {
                      if (event.button === 0) startShortcutLongPress(() => requestPinnedCustomDrinkChange(drink));
                    }}
                    onPointerUp={cancelShortcutLongPress}
                    onPointerLeave={cancelShortcutLongPress}
                    onPointerMove={cancelShortcutLongPress}
                    onPointerCancel={cancelShortcutLongPress}
                  >
                    <span className="favorite-shortcut-icon"><DrinkGlassIcon glass={drink.glass} /></span>
                    <span className="favorite-name">{drink.name}</span>
                  </button>
                  <button
                    type="button"
                    className="favorite-remove"
                    title={`Remove ${drink.name} from the side menu`}
                    aria-label={`Remove ${drink.name} from the side menu`}
                    onClick={() => requestPinnedCustomDrinkChange(drink)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          ) : null}
          <button
            type="button"
            className={pinPickerOpen ? "sidebar-add-custom open" : "sidebar-add-custom"}
            title="Add a custom drink to the side menu"
            aria-label="Add a custom drink to the side menu"
            aria-expanded={pinPickerOpen}
            onClick={() => {
              setPinSearch("");
              setPinPickerOpen((open) => !open);
            }}
          >
            <Plus size={23} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        {pinPickerOpen ? (
          <div className="custom-pin-picker" role="dialog" aria-label="Add drinks to the side menu">
            <div className="custom-pin-picker-heading">
              <strong>Add drinks</strong>
            </div>
            <div className="custom-pin-picker-tools">
              <input
                type="search"
                className="custom-pin-search"
                aria-label="Search recipes to add"
                placeholder="Search recipes"
                value={pinSearch}
                onChange={(event) => setPinSearch(event.target.value)}
              />
            </div>
            <div className="custom-pin-picker-list">
              {pickerRecipes.map((entry) => {
                  const pinned = pinnedRecipeIds.includes(entry.id);
                  return (
                    <button
                      type="button"
                      key={entry.id}
                      className={pinned ? "custom-pin-option selected" : "custom-pin-option"}
                      aria-pressed={pinned}
                      aria-label={`${pinned ? "Remove" : "Add"} ${entry.name} ${pinned ? "from" : "to"} the side menu`}
                      onClick={() => {
                        // Taking a pinned recipe off asks first; adding one does not.
                        if (pinned) {
                          setRecipeToUnpin({ id: entry.id, name: entry.name });
                          return;
                        }
                        togglePinnedRecipe(entry.id);
                      }}
                    >
                      <span className="favorite-shortcut-icon"><DrinkGlassIcon glass={entry.glass} /></span>
                      <span>{entry.name}</span>
                      <span className="custom-pin-mark">{pinned ? "✓" : "+"}</span>
                    </button>
                  );
                })}
              {pickerRecipes.length ? null : (
                <p className="custom-pin-empty">No recipes match “{pinSearch.trim()}”.</p>
              )}
            </div>
          </div>
        ) : null}
        {customDrinkToUnpin ? (
          <div
            className="custom-delete-scrim"
            role="presentation"
            onClick={(event) => {
              if (event.target === event.currentTarget) setCustomDrinkToUnpin(null);
            }}
          >
            <section className="custom-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="custom-delete-title">
              <p className="custom-save-eyebrow">Sidebar shortcut</p>
              <h2 id="custom-delete-title">Remove {customDrinkToUnpin.name}?</h2>
              <p>This removes the shortcut from the left menu. Your saved drink will remain in your profile, under Saved drinks.</p>
              <div className="custom-delete-actions">
                <button type="button" className="chip" onClick={() => setCustomDrinkToUnpin(null)}>Keep drink</button>
                <button type="button" className="buy" onClick={confirmUnpinCustomDrink}>Remove from sidebar</button>
              </div>
            </section>
          </div>
        ) : null}
        {recipeToUnpin ? (
          <div
            className="custom-delete-scrim"
            role="presentation"
            onClick={(event) => {
              if (event.target === event.currentTarget) setRecipeToUnpin(null);
            }}
          >
            <section className="custom-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="recipe-delete-title">
              <p className="custom-save-eyebrow">Sidebar shortcut</p>
              <h2 id="recipe-delete-title">Remove {recipeToUnpin.name}?</h2>
              <p>This removes the shortcut from the left menu. The recipe stays in the Recipes book.</p>
              <div className="custom-delete-actions">
                <button type="button" className="chip" onClick={() => setRecipeToUnpin(null)}>Keep it</button>
                <button type="button" className="buy" onClick={confirmUnpinRecipe}>Remove from sidebar</button>
              </div>
            </section>
          </div>
        ) : null}
        <div
          key={`recipe-flyout-${activeFilter}-${listOpen ? "open" : "closed"}`}
          className={listOpen ? "list-flyout" : "list-flyout closed"}
          style={{ top: `${Math.max(0, allFilters.findIndex((f) => f.id === activeFilter)) * 52}px` }}
        >
          <div className="list-title">
            {allFilters.find((f) => f.id === activeFilter)?.label ?? "Drinks"}
          </div>
          <div className="tabs recipe-list" role="group" aria-label="Recipes">
            {(BOOK_EMPTY_CATEGORIES.has(activeFilter) ? bookRecipes : RECIPES)
              .filter((r) => matchesFilter(r, activeFilter) && (DEFAULT_RECIPE_IDS.has(r.id) || !removedRecipeIds.includes(r.id)))
              .sort((a, b) => Number(isLocked(a, access)) - Number(isLocked(b, access)))
              .map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className="chip"
                  title={r.name}
                  aria-label={r.name}
                  aria-pressed={r.id === recipe.id}
                  onClick={() => choose(r.id)}
                >
                  <span className="drink-list-icon"><DrinkGlassIcon glass={r.glass} /></span>
                  <span className="lbl">{r.name}</span>
                  {isLocked(r, access) ? <LockIcon /> : null}
                </button>
              ))}
          </div>
        </div>
      </aside>

      <div className="topbar">
        <button
          type="button"
          className="menu"
          aria-controls="side"
          aria-expanded={sideOpen}
          onClick={() => setSideOpen(!sideOpen)}
        >
          ☰ Drinks
        </button>
      </div>
      {/* Nothing of the page behind paints under Community, or the drink screen would
          show through the fade as the wrong page. */}
      {communityOpen || communityLeaving || allDrinksOpen ? null : customOpen ? (
        // No book button: the playground is the home screen, so it has nothing to
        // browse back from. Leaving it is what the side rail's drink icons are for.
        <div className={playgroundExiting ? "custom-inline exiting" : "custom-inline"}>
        <CustomDrinkLab
          key="custom-drink"
          onSavePersonal={savePersonalDrink}
          onShareCommunity={shareCustomDrink}
          isSubscriber={access.unlocked}
          onRequestSubscription={() => openPay("sub")}
          onBuildingChange={noteBuilding}
        />
        </div>
      ) : (
        <>
      <p className="sub">{customRecipe ? "Follow the saved ingredients and steps." : "Add each ingredient and watch the glass fill."}</p>
      <div className={inTransition ? "main swapping" : "main"}>
        {customRecipe ? (
          <Maker key={customRecipe.id} recipe={customRecipe} oz={oz} onToggleOz={() => setOz(!oz)} />
        ) : isLocked(recipe, access) ? (
          <Locked recipe={recipe} onPay={openPay} onOpen={() => keepFreeDrink(recipe.id)} />
        ) : (
          <Maker key={recipe.id} recipe={recipe} oz={oz} onToggleOz={() => setOz(!oz)} />
        )}
      </div>
        </>
      )}
    </div>
  );
}
