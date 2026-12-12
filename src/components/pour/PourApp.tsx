import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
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
import { fitPours, type PlannedDrink } from "@/lib/drink-builder";
import { CUSTOM_INGREDIENTS } from "@/lib/drink-catalogue";
import type {
  AssistantCupPreference,
  AssistantDrinkSnapshot,
  AssistantHistoryTurn,
  AssistantMode,
  DrinkCharacter,
  MixologyAnswer,
} from "@/lib/assistant-types";
import { methodFor } from "@/lib/drink-rules";
import {
  GLASSES,
  glassById,
  glassForStyle,
  glassStyleFor,
} from "@/lib/glasses";
import { GlassIcon, GlassOutline, glassStyle } from "@/components/pour/GlassShape";
import { DrinkRequest, type RecentAiDrink } from "@/components/pour/DrinkRequest";
import { AdvancedAssistantError, requestAdvancedAnswer } from "@/lib/advanced-assistant";
import { DEFAULT_FILTER, PLAYGROUND_DRINK, cleanSearch, showsPlayground } from "@/lib/pour-view";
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
type FilterOption = { id: string; label: string; paid: boolean; locked?: boolean; builtin?: boolean; sub?: string };
type CustomCategory = { id: string; label: string; members: string[] };

// Recipes, the drinks screens, and any category you have added for yourself.
const FILTERS: FilterOption[] = [
  { id: "all", label: "All drinks", paid: false, builtin: true, sub: "Every recipe" },
  { id: "healthy", label: "Healthy", paid: false, builtin: true, sub: "Light & fresh" },
  { id: "sweet", label: "Sweet", paid: false, builtin: true, sub: "Sugar and spice" },
  { id: "sodas", label: "Sodas", paid: false, builtin: true, sub: "Bubbly" },
  { id: "juices", label: "Juices", paid: false, builtin: true, sub: "Cold press" },
  // A locked category needs Pour Plus, but it stays in the book's category row.
  { id: "boozy", label: "Boozy", paid: false, locked: true, builtin: true, sub: "With a kick" },
  { id: "seasonal", label: "Seasonal", paid: false, locked: true, builtin: true, sub: "Limited run" },
  // It appears in the book only after the first community drink is bought.
  { id: "purchased", label: "Purchased", paid: false, builtin: true, sub: "Recipes you bought" },
  { id: "alc", label: "Alcoholic", paid: true, builtin: true },
  { id: "comm", label: "Community", paid: true, builtin: true },
];
// These are screens and the built-in drink categories, so they cannot be taken away.
const LOCKED_FILTERS = new Set(["all", "comm", "healthy", "sweet", "boozy", "sodas", "juices", "seasonal", "purchased"]);
// The sodas and the juices come with the free version, so they cannot be removed.
const DEFAULT_RECIPE_IDS = FREE_DRINK_IDS;
/** The drinks that come with Pour: the free book and each seasonal window. None can be removed. */
const KEPT_RECIPE_IDS = new Set([
  ...Array.from(DEFAULT_RECIPE_IDS),
  ...RECIPES.filter((recipe) => Boolean(recipe.seasonal)).map((recipe) => recipe.id),
]);
const BOOK_EMPTY_CATEGORIES = new Set(["all", "healthy", "sweet", "boozy", "sodas", "juices"]);

const DEFAULT_RECIPE = RECIPES[0] as Recipe;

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

// The bar list by its printed name, so a recipe reads back with the same colours and units.
const BAR_BY_LABEL = new Map<string, (typeof CUSTOM_INGREDIENTS)[number]>(
  CUSTOM_INGREDIENTS.map((item) => [item.label, item]),
);
const unitFor = (unit: string): "oz" | "pinch" | "garnish" | "dash" | "piece" | "cup" => {
  if (unit === "garnish") return "garnish";
  if (unit.startsWith("dash")) return "dash";
  if (unit.startsWith("pinch")) return "pinch";
  if (unit === "cup" || unit === "cups") return "cup";
  if (unit === "oz") return "oz";
  return "piece";
};

/**
 * A community recipe read with the builder's own bar list and rules: the same ounce
 * amounts, colours, glass and method the custom page would show for that drink.
 */
function communityDrinkFromRecipe(recipe: Recipe): CommunityMadeDrink {
  const ingredients = recipe.ing.map((item) => {
    const bar = BAR_BY_LABEL.get(item.n);
    const liquid = item.u === "ml";
    const ounces = liquid ? Math.round((item.a / 29.5735) * 4) / 4 : 0;
    return {
      id: bar?.id ?? item.n.toLowerCase().replace(/\s+/g, "-"),
      label: item.n,
      color: item.c ?? bar?.color ?? "#E8D9B8",
      ounces,
      amount: liquid ? ounces : item.a,
      unit: liquid ? ("oz" as const) : unitFor(item.u),
    };
  });
  const totalOz = Math.round(ingredients.reduce((sum, item) => sum + item.ounces, 0) * 10) / 10;
  const method = methodFor(
    recipe.ing.map((item) => ({ category: BAR_BY_LABEL.get(item.n)?.category ?? "other" })),
  );
  return {
    id: recipe.id,
    name: recipe.name,
    by: recipe.by ?? "the Pour team",
    ingredients,
    totalOz,
    glass: glassFor(totalOz),
    method,
  };
}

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
    ing: ingredients.map((ingredient) => {
      if (ingredient.unit === "oz") return {
        n: ingredient.label,
        a: Math.round(ingredient.ounces * 29.5735 * 100) / 100,
        u: "ml",
        c: ingredient.color,
      };
      // A pinch, a dash, a garnish and a cup keep their own word, the way the builder shows them.
      const one = ingredient.amount === 1;
      const unit = ingredient.unit === "dash" ? (one ? "dash" : "dashes")
        : ingredient.unit === "pinch" ? (one ? "pinch" : "pinches")
          : ingredient.unit === "cup" ? (one ? "cup" : "cups")
            : ingredient.unit === "garnish" ? "garnish"
              : "piece";
      return {
        n: ingredient.label,
        a: ingredient.amount,
        u: unit,
        c: ingredient.color,
        fillMl: ingredient.ounces * 29.5735,
      };
    }),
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
  // One rule for every page: the recipe's glass name picks the drawn shape.
  return <GlassIcon glass={glassStyleFor(glass)} />;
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

function CustomDrinkLab({
  onSavePersonal,
  onShareCommunity,
  isSubscriber,
  onRequestSubscription,
  onBuildingChange,
  ingredientsMenuOpen: controlledIngredientsMenuOpen,
  onIngredientsMenuOpenChange,
  saveDialogOpen: controlledSaveDialogOpen,
  onSaveDialogOpenChange,
}: {
  onSavePersonal: (drink: CommunityMadeDrink) => void;
  onShareCommunity: (drink: CommunityMadeDrink) => void;
  isSubscriber: boolean;
  onRequestSubscription: () => void;
  // Tells the app whether a drink is on the bench, so a return to the app keeps it.
  onBuildingChange?: (building: boolean) => void;
  ingredientsMenuOpen?: boolean;
  onIngredientsMenuOpenChange?: (open: boolean) => void;
  saveDialogOpen?: boolean;
  onSaveDialogOpenChange?: (open: boolean) => void;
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
  const [uncontrolledSaveDialogOpen, setUncontrolledSaveDialogOpen] = useState(false);
  const saveDialogOpen = controlledSaveDialogOpen ?? uncontrolledSaveDialogOpen;
  const setSaveDialogOpen = (next: boolean) => {
    if (controlledSaveDialogOpen === undefined) setUncontrolledSaveDialogOpen(next);
    onSaveDialogOpenChange?.(next);
  };
  const [mixMethod, setMixMethod] = useState<"shake" | "stir">("shake");
  // The glass a person picked. Without a pick, the size of the drink picks one.
  const [chosenGlass, setChosenGlass] = useState<string | null>(null);
  const clipId = `glass-${useId().replace(/:/g, "")}`;
  const miniGlassClipId = `glass-mini-${useId().replace(/:/g, "")}`;
  // The playground opens with the Ingredients window shut and every category collapsed.
  const [uncontrolledIngredientsMenuOpen, setUncontrolledIngredientsMenuOpen] = useState(false);
  const ingredientsMenuOpen = controlledIngredientsMenuOpen ?? uncontrolledIngredientsMenuOpen;
  const setIngredientsMenuOpen = (next: boolean) => {
    if (controlledIngredientsMenuOpen === undefined) setUncontrolledIngredientsMenuOpen(next);
    onIngredientsMenuOpenChange?.(next);
  };
  const [openIngredientCategory, setOpenIngredientCategory] = useState<string | null>(null);
  // The alcohol section opens with the list, so its groups are one tap away.
  const [alcoholOpen, setAlcoholOpen] = useState(true);
  const closeIngredients = () => {
    setIngredientsMenuOpen(false);
    setOpenIngredientCategory(null);
    setAlcoholOpen(false);
  };
  // What the reader typed in the ingredient search, which looks across every group.
  const [ingredientSearch, setIngredientSearch] = useState("");
  const ingredientsListRef = useRef<HTMLDivElement | null>(null);
  const [feedback, setFeedback] = useState("Choose ingredients to start your drink.");
  const [assistantAnswer, setAssistantAnswer] = useState<MixologyAnswer | null>(null);
  const [assistantBusy, setAssistantBusy] = useState(false);
  // A failed Advanced call marks the reply as offline, so the badge turns gray.
  const [assistantOffline, setAssistantOffline] = useState(false);
  const [assistantMode, setAssistantMode] = useState<AssistantMode>("any");
  const [preferredGlass, setPreferredGlass] = useState<AssistantCupPreference>("auto");
  const [assistantHistory, setAssistantHistory] = useState<AssistantHistoryTurn[]>([]);
  const [recentAiDrinks, setRecentAiDrinks] = useState<RecentAiDrink[]>([]);
  const assistantAbortRef = useRef<AbortController | null>(null);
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
  // The glass follows what is in it, or the one the person picked. There are no
  // marked lines to hit any more, so any drink with something in it can be served.
  const servedGlass = chosenGlass ?? glassFor(totalOz);
  const glassShape = glassById(glassStyleFor(servedGlass));
  // Every glass has its own standard size, so the fill line tells the truth.
  const capacityOz = glassShape.oz;
  const overGlass = totalOz > capacityOz + 0.001;
  const canServe = pours.length > 0 && totalOz > 0;
  // A wing runs from each colour layer out to the name of that ingredient.
  // Garnishes, bitters and seasonings add no layer, so they get no wing.
  const wingPours = pours
    .filter((pour) => pour.category !== "garnishes" && pour.category !== "bitters" && pour.category !== "seasonings")
    .slice(0, 8);
  // The drink sits between the glass's rim and its floor, so the layers and the
  // wings both use that span.
  const glassSpan = glassShape.floor - glassShape.rim;
  let wingBase = 0;
  const wings = wingPours.map((pour, index) => {
    const amount = pour.amount ?? 0.5;
    // The same scale the layers use, so the line touches its own colour band.
    const attach = Math.max(
      glassShape.rim,
      Math.min(glassShape.floor, glassShape.floor - ((wingBase + amount / 2) / capacityOz) * glassSpan),
    );
    wingBase += amount;
    // The lowest pour points right, the next left, then right again.
    const side: "left" | "right" = index % 2 === 0 ? "right" : "left";
    return {
      key: `${pour.id}-${wingBase}`,
      label: pour.label,
      amount: pourAmountLabel(pour),
      color: pour.color,
      attach,
      labelY: attach,
      side,
    };
  });
  // Space the labels on each side, level with the middle of the liquid, so the
  // left and right lists both have room and no two names overlap.
  for (const side of ["left", "right"] as const) {
    const group = wings.filter((wing) => wing.side === side).sort((a, b) => a.labelY - b.labelY);
    const gap = Math.min(20, 88 / Math.max(1, group.length - 1));
    const span = gap * Math.max(0, group.length - 1);
    const mean = group.reduce((sum, wing) => sum + wing.attach, 0) / Math.max(1, group.length);
    const start = Math.max(4, Math.min(mean - span / 2, 96 - span));
    group.forEach((wing, index) => {
      wing.labelY = Math.max(4, Math.min(96, start + index * gap));
    });
  }
  // The colour bands, stacked from the glass's floor up to its rim.
  let layerBase = 0;
  const layers = pours
    .filter((pour) => pour.category !== "garnishes" && pour.category !== "bitters" && pour.category !== "seasonings")
    .map((pour, index) => {
      const amount = pour.amount ?? 0.5;
      const height = Math.min(glassSpan, (amount / capacityOz) * glassSpan);
      const y = glassShape.floor - Math.min(glassSpan, ((layerBase + amount) / capacityOz) * glassSpan);
      layerBase += amount;
      return { key: `${pour.id}-${index}`, color: pour.color, y, height };
    });
  // Garnishes, bitters and seasonings add no layer, so they have no wing. One short line keeps
  // their amounts in view without bringing back the full list.
  const extras = pours.filter(
    (pour) => pour.category === "garnishes" || pour.category === "bitters" || pour.category === "seasonings",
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

  // Escape closes the save dialog or the open Ingredients window.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (saveDialogOpen) setSaveDialogOpen(false);
      else if (ingredientsMenuOpen) closeIngredients();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [saveDialogOpen, ingredientsMenuOpen]);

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

  // Pours a planned drink, whichever path made the plan.
  const pourPlannedDrink = (plan: PlannedDrink, nextCharacter?: DrinkCharacter) => {
    // Alcohol stays behind Pour Plus, whichever way the ingredient gets in the glass.
    if (!isSubscriber && plan.pours.some((pour) => ALCOHOL_GROUPS.has(pour.category))) {
      onRequestSubscription();
      return;
    }
    setPours(plan.pours.map((pour) => ({ ...pour }) as Pour));
    // A named glass fills to its own size, so the glass reads full, not part full.
    setChosenGlass(plan.glass);
    setDrinkName(plan.name);
    setDrinkDescription(plan.steps.join("\n"));
    setMixMethod(plan.method);
    if (nextCharacter) setCharacter({ ...nextCharacter });
    setMixing(null);
    setMixed(false);
    setServed(false);
    setSaveDestination(null);
    setSaveDialogOpen(false);
    setFeedback(`${plan.totalOz} oz in a ${plan.glass.toLowerCase()}. Mix and serve when it looks right.`);
  };

  const cancelAssistant = () => {
    assistantAbortRef.current?.abort();
    assistantAbortRef.current = null;
    setAssistantBusy(false);
    setFeedback("Canceled. Ask whenever you are ready.");
  };

  // The AI Drink Maker sends the description, mode, cup size, and context to the server.
  const askOnlineAssistant = async (text: string) => {
    const message = text.trim();
    if (!message) return;
    if (!isSubscriber) {
      onRequestSubscription();
      return;
    }
    assistantAbortRef.current?.abort();
    const controller = new AbortController();
    assistantAbortRef.current = controller;
    setAssistantBusy(true);
    setAssistantOffline(false);
    setFeedback("Crafting your drink…");
    const timer = window.setTimeout(() => controller.abort(), 28000);

    const activeSnapshot: AssistantDrinkSnapshot | null =
      assistantAnswer?.kind === "drink"
        ? {
            name: assistantAnswer.plan.name,
            glass: assistantAnswer.plan.glass,
            method: assistantAnswer.plan.method,
            pours: assistantAnswer.plan.pours.map((p) => ({
              label: p.label,
              amount: p.amount,
              category: p.category,
            })),
          }
        : pours.length > 0
          ? {
              name: drinkName.trim() || "Current Mix",
              glass: servedGlass,
              method: mixMethod,
              pours: pours.map((p) => ({
                label: p.label,
                amount: p.amount ?? 0.5,
                category: p.category,
              })),
            }
          : null;

    try {
      const hasContext =
        assistantMode !== "any" ||
        preferredGlass !== "auto" ||
        assistantHistory.length > 0 ||
        Boolean(activeSnapshot);
      const answer = await requestAdvancedAnswer(
        hasContext
          ? {
              message,
              mode: assistantMode,
              preferredGlass,
              history: assistantHistory,
              currentDrink: activeSnapshot,
            }
          : message,
        controller.signal,
      );
      setAssistantAnswer(answer);
      setAssistantOffline(false);
      setAssistantHistory((prev) => [
        ...prev.slice(-4),
        { role: "user" as const, text: message },
        {
          role: "assistant" as const,
          text: answer.message,
          ...(answer.kind === "drink" ? { drinkName: answer.plan.name } : {}),
        },
      ]);
      if (answer.kind === "drink") {
        setRecentAiDrinks((prev) => {
          const entry: RecentAiDrink = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            answer,
          };
          return [entry, ...prev.filter((item) => item.answer.plan.name !== answer.plan.name)].slice(0, 6);
        });
        setFeedback(`${answer.plan.totalOz} oz in a ${answer.plan.glass.toLowerCase()}. Pour it when ready.`);
      } else {
        setFeedback("Tell me a bit more and I will build it.");
      }
    } catch (error) {
      if (controller.signal.aborted && assistantAbortRef.current !== controller) {
        return;
      }
      const status = error instanceof AdvancedAssistantError ? error.status : 0;
      const messageText =
        error instanceof AdvancedAssistantError && error.message
          ? error.message
          : "AI drink maker needs the internet. Check your connection and try again.";
      if (status === 402) onRequestSubscription();
      setAssistantAnswer({ kind: "question", message: messageText });
      setAssistantOffline(true);
      setFeedback(messageText);
    } finally {
      window.clearTimeout(timer);
      if (assistantAbortRef.current === controller) {
        assistantAbortRef.current = null;
      }
      setAssistantBusy(false);
    }
  };

  // The online helper is the only assistant now.
  const askAssistant = (text = drinkRequest) => {
    if (assistantBusy) return;
    void askOnlineAssistant(text);
  };

  // One tap moves left or right to the next glass. A smaller glass fits the pours to its size.
  const cycleGlass = (step: 1 | -1 = 1) => {
    if (mixing) return;
    const at = GLASSES.findIndex((glass) => glass.id === glassShape.id);
    const next = GLASSES[(at + step + GLASSES.length) % GLASSES.length]!;
    setChosenGlass(next.label);
    if (totalOz > next.oz) {
      setPours((current) => fitPours(current as never, next.oz) as Pour[]);
      setFeedback(`${totalOzLabel} oz is more than a ${next.short.toLowerCase()} holds. I fitted the pours to ${next.oz} oz.`);
    } else {
      setFeedback(`Serving in a ${next.short.toLowerCase()}. It holds ${next.oz} oz.`);
    }
    setMixed(false);
    setServed(false);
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
    assistantAbortRef.current?.abort();
    assistantAbortRef.current = null;
    setPours([]);
    setChosenGlass(null);
    setCharacter({ healthy: false, sweet: false, boozy: false });
    setDrinkName("");
    setDrinkDescription("");
    setDrinkRequest("");
    setMixing(null);
    setMixed(false);
    setServed(false);
    setSaveDestination(null);
    setSaveDialogOpen(false);
    setAssistantAnswer(null);
    setAssistantHistory([]);
    setAssistantBusy(false);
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
          <span>Ask the Mixology Assistant for a drink, or pour it yourself, one ingredient at a time.</span>
        </header>
        <div className="custom-game">
          <section className="custom-visual" aria-label="Your custom glass">
            <div className="custom-glass-frame">
            <div
              className="custom-glass-wrap"
              data-glass={glassShape.id}
              style={{ "--glass-aspect": glassShape.aspect } as CSSProperties}
            >
              <div className={`custom-glass${mixing === "shake" ? " shake" : ""}`}>
                {/* The drink fills the real bowl of the chosen glass. */}
                <svg
                  className="custom-glass-svg"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <clipPath id={clipId}>
                      <path d={glassShape.clip} />
                    </clipPath>
                  </defs>
                  {/* A flat body, so the glass reads as a solid drawing. */}
                  {glassShape.outline.filter((d) => d.endsWith("Z")).map((d, index) => (
                    <path key={`body-${index}`} className="custom-glass-body" d={d} />
                  ))}
                  <g clipPath={`url(#${clipId})`}>
                    {layers.map((layer) => (
                      <rect
                        key={layer.key}
                        className="custom-layer"
                        x="0"
                        width="100"
                        y={layer.y.toFixed(3)}
                        height={layer.height.toFixed(3)}
                        fill={layer.color}
                      />
                    ))}
                  </g>
                  {glassShape.outline.map((d, index) => (
                    <path key={index} className="custom-glass-line" d={d} />
                  ))}
                  {/* Front parts, such as the jug's tap, cover the lines behind them. */}
                  {glassShape.solid?.map((d, index) => (
                    <path key={`solid-${index}`} className="custom-glass-solid" d={d} />
                  ))}
                </svg>
              </div>
              {/* Each name sits beside its colour band and is underlined in that colour. */}
              {wings.length > 0 ? (
                <div className="custom-wings">
                  {wings.map((wing) => (
                    <span
                      key={wing.key}
                      className={`custom-wing ${wing.side}`}
                      style={{
                        top: `${wing.labelY.toFixed(2)}%`,
                        color: `color-mix(in srgb, ${wing.color} 70%, var(--foreground))`,
                      }}
                      aria-hidden="true"
                    >
                      <span className="custom-wing-text">
                        <span className="custom-wing-name">{wing.label}</span>
                        <b>{wing.amount}</b>
                      </span>
                      {/* The dot sits on the side furthest from the glass. */}
                      <i className="custom-wing-dot" style={{ background: wing.color }} />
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
              {/* A tap in the middle moves to the next one, with no menu. */}
              <button
                type="button"
                className="custom-glass-tap"
                aria-label={`Change the glass. Now a ${glassShape.short.toLowerCase()}, ${glassShape.oz} ounces.`}
                onClick={() => cycleGlass(1)}
              />
            </div>
            {/* The glass sides are the main control: left goes back, right goes on. */}
            <button
              type="button"
              className="custom-glass-side custom-glass-side-left"
              aria-label="Previous glass from the left side"
              onClick={() => cycleGlass(-1)}
            />
            <button
              type="button"
              className="custom-glass-side custom-glass-side-right"
              aria-label="Next glass from the right side"
              onClick={() => cycleGlass(1)}
            />
            </div>
            <div className="custom-glass-switch">
              <button
                type="button"
                className="custom-glass-step"
                aria-label="Previous glass"
                onClick={() => cycleGlass(-1)}
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
              <p className="custom-glass-name">{glassShape.label}</p>
              <button
                type="button"
                className="custom-glass-step"
                aria-label="Next glass"
                onClick={() => cycleGlass(1)}
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
            <p className="custom-glass-hint">Tap a side or the arrows to change it</p>
            <p className={overGlass ? "custom-fill over" : "custom-fill"}>
              {totalOzLabel} / {capacityOz} oz capacity
            </p>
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
              maxLength={48}
              placeholder="Your Custom Mix"
              onChange={(event) => setDrinkName(event.target.value)}
            />
            <DrinkRequest
              value={drinkRequest}
              answer={assistantAnswer}
              mode={assistantMode}
              preferredGlass={preferredGlass}
              recentDrinks={recentAiDrinks}
              isSubscriber={isSubscriber}
              onRequestSubscription={onRequestSubscription}
              busy={assistantBusy}
              advancedOffline={assistantOffline}
              onModeChange={setAssistantMode}
              onPreferredGlassChange={setPreferredGlass}
              onChange={(value) => {
                setDrinkRequest(value);
                setAssistantOffline(false);
              }}
              onAsk={askAssistant}
              onCancel={cancelAssistant}
              onPour={pourPlannedDrink}
              onSelectRecent={(recent) => {
                setAssistantAnswer(recent.answer);
                setAssistantOffline(false);
              }}
            />
            <div className="custom-ingredients">
              <button
                type="button"
                className="custom-ingredients-open"
                aria-haspopup="dialog"
                aria-expanded={ingredientsMenuOpen}
                onClick={() => setIngredientsMenuOpen(true)}
              >
                <span>Pour Solo</span>
              </button>
              {/* The list opens in its own window, over the page. */}
              <div
                className={`custom-ingredients-scrim${ingredientsMenuOpen ? " open" : ""}`}
                aria-hidden="true"
                onClick={closeIngredients}
              />
              <section
                className={`custom-ingredients-window${ingredientsMenuOpen ? " open" : ""}`}
                role="dialog"
                aria-modal="true"
                aria-labelledby="custom-ingredients-title"
              >
                <header className="custom-ingredients-window-head">
                  <h2 id="custom-ingredients-title">Pour Solo</h2>
                  <button type="button" className="custom-ingredients-close" aria-label="Close Pour Solo" onClick={closeIngredients}>
                    ×
                  </button>
                </header>
                {/* The glass stays in view while the list scrolls under it. */}
                <div className="custom-ingredients-glass">
                  <div className="custom-ingredients-glass-art" aria-hidden="true">
                    <svg className="custom-glass-svg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
                      <defs>
                        <clipPath id={miniGlassClipId}>
                          <path d={glassShape.clip} />
                        </clipPath>
                      </defs>
                      {glassShape.outline.filter((d) => d.endsWith("Z")).map((d, index) => (
                        <path key={`mini-body-${index}`} className="custom-glass-body" d={d} />
                      ))}
                      <g clipPath={`url(#${miniGlassClipId})`}>
                        {layers.map((layer) => (
                          <rect
                            key={`mini-${layer.key}`}
                            className="custom-layer"
                            x="0"
                            width="100"
                            y={layer.y.toFixed(3)}
                            height={layer.height.toFixed(3)}
                            fill={layer.color}
                          />
                        ))}
                      </g>
                      {glassShape.outline.map((d, index) => (
                        <path key={`mini-line-${index}`} className="custom-glass-line" d={d} />
                      ))}
                      {glassShape.solid?.map((d, index) => (
                        <path key={`mini-solid-${index}`} className="custom-glass-solid" d={d} />
                      ))}
                    </svg>
                  </div>
                  <div className="custom-ingredients-glass-meta">
                    <strong>{glassShape.label}</strong>
                    <span className={overGlass ? "over" : undefined}>
                      {totalOzLabel} / {capacityOz} oz capacity
                    </span>
                    <small>{drinkName.trim() || "Your Custom Mix"}</small>
                  </div>
                  <p className="custom-ingredients-glass-hint">Tap to change the glass</p>
                  {/* One tap moves to the next glass, in the same order as the playground. */}
                  <button
                    type="button"
                    className="custom-ingredients-glass-tap"
                    aria-label={`Change the glass in Pour Solo. Now a ${glassShape.short.toLowerCase()}, ${glassShape.oz} ounces.`}
                    onClick={() => cycleGlass(1)}
                  />
                </div>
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
                </div>
                <div className="custom-splashes" role="group" aria-label="Ingredients" ref={ingredientsListRef}>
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
                <section className="custom-solo" aria-label="Mix by hand">
                  <h3 className="custom-solo-title">Mix by hand</h3>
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
              </section>
            </div>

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
  // The recipe's own glass picks the shape and the bowl the drink fills.
  const glassShape = glassForStyle(recipe.glass);
  return (
    <div className={actionAnimation ? `stage action-${actionAnimation}` : "stage"}>
      <div className="glass-wrap" style={glassStyle(glassShape)}>
        <div
          className="glass"
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && actionAnimation === "shake") {
              onActionAnimationEnd();
            }
          }}
        >
        <GlassOutline glass={glassShape.id} className="glass-body-layer" part="body" />
        <div className="bowl">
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
        </div>
        <div className="gar">
          {/* A garnish lands on the glass the moment its ingredient is added. */}
          {added.flatMap((k) => {
            const ingredientName = recipe.ing[k]?.n ?? "";
            return (GARNISHES[ingredientName] ?? []).map((piece, n) => (
              <Garnish key={`${round}-${k}-${n}`} piece={piece} />
            )            );
          })}
        </div>
        <GlassOutline glass={glassShape.id} className="glass-outline" part="line" />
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
  communityLocked = false,
  onBuyCommunity,
}: {
  recipe: Recipe;
  oz: boolean;
  onToggleOz: () => void;
  communityLocked?: boolean;
  onBuyCommunity?: () => void;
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
        {isCommunity && communityLocked ? (
          <div className="community-recipe-lock">
            <LockIcon size={30} />
            <h3>Recipe locked</h3>
            <p>
              The steps and ingredients are hidden. Buy this community drink to see them and keep
              it in your downloads.
            </p>
            <button type="button" className="buy" onClick={() => onBuyCommunity?.()}>
              Buy &amp; download: {SINGLE_RECIPE_PRICE}
            </button>
            <p className="demo">This is a demo. No real payment is taken.</p>
          </div>
        ) : (
          <>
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
          </>
        )}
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
                ? `Includes every alcoholic recipe too. Community downloads are ${SINGLE_RECIPE_PRICE} each. Cancel any time.`
                : "All alcoholic recipes and the community board. Cancel any time."}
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

/**
 * The picture beside a shared drink: the handle's initials stand in for a photo,
 * and the handle picks a steady pastel tint so two people never share one look.
 */
const handleInitials = (by: string) => {
  const parts = by.replace(/^@/, "").split(/[^a-zA-Z0-9]+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "P";
  const second = parts[1]?.[0] ?? parts[0]?.[1] ?? "";
  return (first + second).toUpperCase();
};
const handleHue = (by: string) => crowdSeed(by, 11) % 360;

/**
 * The dock: each bubble grows and brightens as it crosses the middle of its box,
 * like the scale on a drinks machine. It only runs while the box scrolls.
 */
const attachDock = (box: HTMLElement, itemSelector: string) => {
  let frame = 0;
  const place = () => {
    frame = 0;
    const rect = box.getBoundingClientRect();
    const mid = rect.top + rect.height / 2;
    const half = Math.max(1, rect.height / 2);
    const scrolls = box.scrollHeight > box.clientHeight + 1;
    box.classList.toggle("has-overflow", scrolls);
    box.querySelectorAll<HTMLElement>(itemSelector).forEach((item) => {
      if (!scrolls) {
        item.style.setProperty("--lens", "1");
        item.style.setProperty("--fade", "1");
        return;
      }
      const r = item.getBoundingClientRect();
      const t = Math.max(0, 1 - Math.abs(r.top + r.height / 2 - mid) / half);
      item.style.setProperty("--lens", (0.985 + t * 0.115).toFixed(3));
      item.style.setProperty("--fade", (0.78 + t * 0.22).toFixed(3));
    });
  };
  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(place);
  };
  place();
  // The screen opens with an animation, so the first measurement can be early.
  const later = window.setTimeout(place, 300);
  // The bubbles can arrive after the board mounts, so watch the board itself.
  const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onScroll);
  observer?.observe(box);
  const mutations = typeof MutationObserver === "undefined" ? null : new MutationObserver(onScroll);
  mutations?.observe(box, { childList: true });
  box.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  return () => {
    if (frame) cancelAnimationFrame(frame);
    window.clearTimeout(later);
    observer?.disconnect();
    mutations?.disconnect();
    box.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
    box.classList.remove("has-overflow");
    box.querySelectorAll<HTMLElement>(itemSelector).forEach((item) => {
      item.style.removeProperty("--lens");
      item.style.removeProperty("--fade");
    });
  };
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
  // Categories you keep yourself, in this browser.
  const [customCategories, setCustomCategories] = useState<CustomCategory[]>([]);
  // What the reader typed in the book's search box.
  const [recipeSearch, setRecipeSearch] = useState("");
  // Drinks taken off the Recipes list. They are kept out of this browser, not deleted.
  const [removedRecipeIds, setRemovedRecipeIds] = useState<string[]>([]);
  // Categories the reader has taken away from the book. Recipes and Community never are.
  const [hiddenCategories, setHiddenCategories] = useState<string[]>([]);
  // Local overrides let navigation update synchronously on the click frame before host props catch up.
  const [ownFilter, setOwnFilter] = useState<string | null>(null);
  const [ownDrinkId, setOwnDrinkId] = useState<string | null>(null);
  useEffect(() => {
    setOwnFilter(null);
  }, [filter]);
  const activeDrinkId = ownDrinkId ?? drinkId;
  const activeFilter = ownFilter
    ?? (FILTERS.some((f) => f.id === filter) || customCategories.some((c) => c.id === filter) ? filter : "all");
  const recipe = RECIPES.find((r) => r.id === activeDrinkId) ?? DEFAULT_RECIPE;

  // Ounces are the default measure; the toggle switches the steps to millilitres.
  const [oz, setOz] = useState(true);
  const [listOpen, setListOpen] = useState(false);
  // Deep links to a named drink open directly on that drink; otherwise the book opens first.
  const startsOnDrink = !showsPlayground(drinkId);
  const [allDrinksOpen, setAllDrinksOpen] = useState(() => !startsOnDrink);
  // The book opens on its honeycomb category menu. A category opens its own drinks
  // inline directly below the tapped category bubble.
  const [bookListOpen, setBookListOpen] = useState(false);
  const [favoriteDrinkIds, setFavoriteDrinkIds] = useState<string[]>([]);
  const [pinnedCustomDrinkIds, setPinnedCustomDrinkIds] = useState<string[]>([]);
  // Recipes from the Recipes page, pinned to the side menu from the plus button.
  const [pinnedRecipeIds, setPinnedRecipeIds] = useState<string[]>([]);
  const [customDrinkToUnpin, setCustomDrinkToUnpin] = useState<CommunityMadeDrink | null>(null);
  // A recipe pinned to the side menu, waiting for a yes before it comes off.
  const [recipeToUnpin, setRecipeToUnpin] = useState<{ id: string; name: string } | null>(null);
  const [communityOpen, setCommunityOpen] = useState(false);
  // A drink opened from Community goes back there, not to the recipe book.
  const [openedFromCommunity, setOpenedFromCommunity] = useState(() => startsOnDrink && filter === "comm");
  // A drink opened from the recipe book goes back to the book.
  const [openedFromBook, setOpenedFromBook] = useState(() => startsOnDrink && filter !== "comm");
  // A drink opened from the book's own drink list goes back to the menu, not a category.
  const [openedFromBookMenu, setOpenedFromBookMenu] = useState(false);
  // The profile sits on the Community screen, to the right of its heading.
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileName, setProfileName] = useState("Guest");
  const [profileEditing, setProfileEditing] = useState(false);
  const [profileDraft, setProfileDraft] = useState("");
  const [ingredientsMenuOpen, setIngredientsMenuOpen] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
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
  // How many of the ranked drinks the board holds. It starts at ten and grows by
  // twenty-five when “Show more” is tapped, so a hundred drinks cost nothing until asked for.
  const [communityShown, setCommunityShown] = useState(10);
  const showMoreCommunityDrinks = () => setCommunityShown((count) => count + 25);
  // A new ranking starts again from the top ten, or the board would open scrolled away.
  const chooseCommunitySort = (sort: "loved" | "downloaded" | "recent") => {
    setCommunitySort(sort);
    setCommunityShown(10);
  };
  // Leaving the users screen and coming back shows the top ten again, so the
  // board never returns part way down a longer list.
  useEffect(() => {
    if (communityOpen) setCommunityShown(10);
  }, [communityOpen]);
  const [selectedMadeDrink, setSelectedMadeDrink] = useState<CommunityMadeDrink | null>(null);
  const customRecipe = useMemo(
    () => selectedMadeDrink ? savedDrinkToRecipe(selectedMadeDrink) : null,
    [selectedMadeDrink],
  );
  // Exactly one screen shows at a time, and the rail marks that one: the playground,
  // the Recipes book, Community, or a drink inside them.
  const showingCommunity = communityOpen;
  const showingBook = !communityOpen && allDrinksOpen;
  const customOpen = showsPlayground(activeDrinkId) && !selectedMadeDrink && !communityOpen && !allDrinksOpen;
  // A drink is open: the rail's recipes icon leads back to the book you picked it from.
  const recipeOpen = !customOpen && !showingBook && !showingCommunity;
  const [sideOpen, setSideOpen] = useState(false);
  const [pinPickerOpen, setPinPickerOpen] = useState(false);
  // The search beside the picker's heading, which narrows the drinks it lists.
  const [pinSearch, setPinSearch] = useState("");
  const [min, setMin] = useState(true);
  const [access, setAccess] = useState<Access>({ unlocked: false, owned: [] });
  // A community drink's steps and ingredients stay hidden until it is bought. Your own
  // saved and shared mixes are not charged, and an existing download stays unlocked.
  const communityDetailDrink = selectedMadeDrink
    ? personalMadeDrinks.some((drink) => drink.id === selectedMadeDrink.id) ||
      selectedMadeDrink.by === "You"
      ? null
      : selectedMadeDrink
    : recipe.cat === "comm"
      ? communityDrinkFromRecipe(recipe)
      : null;
  const communityDetailOwned = communityDetailDrink
    ? access.owned.includes(communityDetailDrink.id) ||
      downloadedDrinks.some((drink) => drink.id === communityDetailDrink.id)
    : false;
  const communityRecipeLocked = Boolean(communityDetailDrink && !communityDetailOwned);
  // A community drink the reader has bought. It is theirs: it leaves the board, it
  // opens without the membership wall, and it cannot be removed.
  const isBoughtCommunityDrink = (id: string) =>
    access.owned.includes(id) || downloadedDrinks.some((kept) => kept.id === id);
  // The Seasonal category follows the calendar. A resume checks the date again, so a
  // new window swaps the ten drinks without a restart.
  const [seasonalNow, setSeasonalNow] = useState(() => new Date());
  const [pay, setPay] = useState<PayMode | null>(null);
  const [processing, setProcessing] = useState(false);
  const payButton = useRef<HTMLButtonElement>(null);
  const payTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shortcutPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressShortcutClick = useRef(false);
  // True while a category's drink bubbles fold back into its bubble, before the menu.
  const [bookGathering, setBookGathering] = useState(false);
  const [gatheringFilter, setGatheringFilter] = useState<string | null>(null);
  const bookGatherTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  type PourScreen = "book" | "community" | "playground" | "drink";
  type PourOverlay =
    | null
    | { kind: "profile" }
    | { kind: "pay"; mode: PayMode }
    | { kind: "pinPicker" }
    | { kind: "unpinCustom"; drink: CommunityMadeDrink }
    | { kind: "unpinRecipe"; recipe: { id: string; name: string } }
    | { kind: "ingredientsMenu" }
    | { kind: "saveDialog" };
  type PourNavSnapshot = {
    sessionId: string;
    seq: number;
    screen: PourScreen;
    filter: string;
    bookListOpen: boolean;
    drinkId: string;
    selectedMadeDrink: CommunityMadeDrink | null;
    openedFromCommunity: boolean;
    openedFromBook: boolean;
    openedFromBookMenu: boolean;
    overlay: PourOverlay;
  };
  type PourNavDraft = Omit<PourNavSnapshot, "sessionId" | "seq">;

  const currentScreen: PourScreen = showingCommunity
    ? "community"
    : showingBook
      ? "book"
      : customOpen
        ? "playground"
        : "drink";
  const currentOverlay: PourOverlay = customDrinkToUnpin
    ? { kind: "unpinCustom", drink: customDrinkToUnpin }
    : recipeToUnpin
      ? { kind: "unpinRecipe", recipe: recipeToUnpin }
      : pinPickerOpen
        ? { kind: "pinPicker" }
        : pay
          ? { kind: "pay", mode: pay }
          : profileOpen
            ? { kind: "profile" }
            : saveDialogOpen
              ? { kind: "saveDialog" }
              : ingredientsMenuOpen
                ? { kind: "ingredientsMenu" }
                : null;

  const currentDraftRef = useRef<PourNavDraft>({
    screen: currentScreen,
    filter: activeFilter,
    bookListOpen,
    drinkId: showsPlayground(activeDrinkId) ? PLAYGROUND_DRINK : activeDrinkId,
    selectedMadeDrink,
    openedFromCommunity,
    openedFromBook,
    openedFromBookMenu,
    overlay: currentOverlay,
  });
  currentDraftRef.current = {
    screen: currentScreen,
    filter: activeFilter,
    bookListOpen,
    drinkId: showsPlayground(activeDrinkId) ? PLAYGROUND_DRINK : activeDrinkId,
    selectedMadeDrink,
    openedFromCommunity,
    openedFromBook,
    openedFromBookMenu,
    overlay: currentOverlay,
  };

  const navSessionIdRef = useRef<string>(`pour-${Math.random().toString(36).slice(2, 10)}`);
  const navSeqRef = useRef<number>(0);
  const navStackRef = useRef<PourNavSnapshot[]>([]);
  const pendingBackStepsRef = useRef<number>(0);

  const buildSearchUrl = (nextDrinkId: string, nextFilter: string) => {
    if (typeof window === "undefined") return "";
    const params = new URLSearchParams(window.location.search);
    const cleaned = cleanSearch(nextDrinkId, nextFilter);
    if (cleaned.drink) params.set("drink", cleaned.drink);
    else params.delete("drink");
    if (cleaned.filter) params.set("filter", cleaned.filter);
    else params.delete("filter");
    const query = params.toString();
    return query ? `${window.location.pathname}?${query}` : window.location.pathname;
  };

  const writeHistoryEntry = (method: "pushState" | "replaceState", snapshot: PourNavSnapshot, keepHref = false) => {
    if (typeof window === "undefined") return;
    const cur = (window.history.state ?? {}) as Record<string, unknown>;
    let nextState: Record<string, unknown>;
    if (method === "pushState") {
      const nextIndex = typeof cur.__TSR_index === "number" ? cur.__TSR_index + 1 : undefined;
      const nextKey = Math.random().toString(36).slice(2, 8);
      nextState = {
        ...cur,
        ...(nextIndex !== undefined ? { __TSR_index: nextIndex, key: nextKey, __TSR_key: nextKey } : {}),
        __pourNav: snapshot,
      };
    } else {
      nextState = { ...cur, __pourNav: snapshot };
    }
    const url = keepHref ? window.location.href : buildSearchUrl(snapshot.drinkId, snapshot.filter);
    window.history[method](nextState, "", url);
  };

  const sameNavPosition = (a: PourNavDraft, b: PourNavDraft) =>
    a.screen === b.screen &&
    a.filter === b.filter &&
    a.bookListOpen === b.bookListOpen &&
    a.drinkId === b.drinkId &&
    (a.selectedMadeDrink?.id ?? null) === (b.selectedMadeDrink?.id ?? null) &&
    (a.overlay?.kind ?? null) === (b.overlay?.kind ?? null);

  const pushNav = (partial: Partial<PourNavDraft>) => {
    const base = navStackRef.current[navSeqRef.current] ?? currentDraftRef.current;
    const draft: PourNavDraft = { ...base, ...partial };
    const top = navStackRef.current[navSeqRef.current];
    if (top && sameNavPosition(top, draft)) return;
    const nextSeq = navSeqRef.current + 1;
    const snapshot: PourNavSnapshot = { ...draft, sessionId: navSessionIdRef.current, seq: nextSeq };
    navStackRef.current = [...navStackRef.current.slice(0, navSeqRef.current + 1), snapshot];
    navSeqRef.current = nextSeq;
    writeHistoryEntry("pushState", snapshot);
  };

  const replaceNav = (partial: Partial<PourNavDraft>, keepHref = false) => {
    const base = navStackRef.current[navSeqRef.current] ?? currentDraftRef.current;
    const snapshot: PourNavSnapshot = {
      ...base,
      ...partial,
      sessionId: navSessionIdRef.current,
      seq: navSeqRef.current,
    };
    navStackRef.current[navSeqRef.current] = snapshot;
    writeHistoryEntry("replaceState", snapshot, keepHref);
  };

  const popNavIfTop = useCallback((matches: (top: PourNavSnapshot, prev: PourNavSnapshot | undefined) => boolean) => {
    if (navSeqRef.current <= 0) return false;
    const top = navStackRef.current[navSeqRef.current];
    const prev = navStackRef.current[navSeqRef.current - 1];
    if (!top || !prev || !matches(top, prev)) return false;
    navSeqRef.current -= 1;
    if (typeof window !== "undefined") {
      const hostState = (window.history.state as { __pourNav?: PourNavSnapshot } | null)?.__pourNav;
      if (hostState?.sessionId === navSessionIdRef.current && hostState.seq === top.seq) {
        pendingBackStepsRef.current += 1;
        window.history.back();
      }
    }
    return true;
  }, []);

  // Stamp the initial history entry once on mount without altering the current URL.
  useEffect(() => {
    const initialSnap: PourNavSnapshot = {
      ...currentDraftRef.current,
      sessionId: navSessionIdRef.current,
      seq: 0,
    };
    navSeqRef.current = 0;
    navStackRef.current = [initialSnap];
    writeHistoryEntry("replaceState", initialSnap, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cancelBookGather = useCallback(() => {
    if (bookGatherTimer.current) {
      clearTimeout(bookGatherTimer.current);
      bookGatherTimer.current = null;
    }
    setBookGathering(false);
    setGatheringFilter(null);
  }, []);

  const openBook = useCallback(() => {
    setAllDrinksOpen(true);
  }, []);

  // The drink the rail's back arrow leads back to, so the book opens on its own row.
  const bookReturnId = useRef<string | null>(null);
  useEffect(() => {
    const wanted = bookReturnId.current;
    if (!showingBook || !bookListOpen || !wanted) return;
    bookReturnId.current = null;
    // One frame later the book has drawn its rows and can be scrolled to the drink.
    const frame = requestAnimationFrame(() => {
      const row = Array.from(document.querySelectorAll<HTMLElement>(".all-drink-entry")).find(
        (entry) => entry.getAttribute("data-recipe-id") === wanted,
      );
      row?.scrollIntoView?.({ block: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, [showingBook, bookListOpen]);

  // Back from the drinks to the honeycomb menu. The drink bubbles gather into the
  // category bubble first, so the list folds back into the honeycomb it came from.
  const returnToCategories = useCallback((closingFilter?: string, restoreFocus = true) => {
    if (bookGatherTimer.current) return;
    if (closingFilter) setGatheringFilter(closingFilter);
    setBookGathering(true);
    bookGatherTimer.current = setTimeout(() => {
      bookGatherTimer.current = null;
      setBookGathering(false);
      setGatheringFilter(null);
      restoreCategoryFocusRef.current = restoreFocus;
      setBookListOpen(false);
      setRecipeSearch("");
    }, 220);
  }, []);

  const returnToBook = () => {
    cancelBookGather();
    const nextBookListOpen = !openedFromBookMenu;
    const returnFilter = nextBookListOpen ? activeFilter : DEFAULT_FILTER;
    bookReturnId.current = selectedMadeDrink ? `custom-${selectedMadeDrink.id}` : recipe.id;
    setOpenedFromCommunity(false);
    setCommunityOpen(false);
    openBook();
    setBookListOpen(nextBookListOpen);
    setOpenedFromBook(false);
    setOpenedFromBookMenu(false);
    setSelectedMadeDrink(null);
    setOwnDrinkId(PLAYGROUND_DRINK);
    setOwnFilter(returnFilter);
    const popped = popNavIfTop(
      (top, prev) => top.screen === "drink" && Boolean(prev && prev.screen === "book" && prev.bookListOpen === nextBookListOpen),
    );
    if (!popped) {
      pushNav({
        screen: "book",
        filter: returnFilter,
        bookListOpen: nextBookListOpen,
        drinkId: PLAYGROUND_DRINK,
        selectedMadeDrink: null,
        openedFromCommunity: false,
        openedFromBook: false,
        openedFromBookMenu: false,
        overlay: null,
      });
    }
    onHome();
  };

  // The rail's Community chip turns into an arrow while a community drink is open.
  const returnToCommunity = () => {
    cancelBookGather();
    setOpenedFromCommunity(false);
    setOpenedFromBook(false);
    setOpenedFromBookMenu(false);
    setSelectedMadeDrink(null);
    setOwnDrinkId(PLAYGROUND_DRINK);
    setOwnFilter("comm");
    setAllDrinksOpen(false);
    setBookListOpen(false);
    setCommunityOpen(true);
    const popped = popNavIfTop(
      (top, prev) => top.screen === "drink" && Boolean(prev && prev.screen === "community" && !prev.overlay),
    );
    if (!popped) {
      pushNav({
        screen: "community",
        filter: "comm",
        bookListOpen: false,
        drinkId: PLAYGROUND_DRINK,
        selectedMadeDrink: null,
        openedFromCommunity: false,
        openedFromBook: false,
        openedFromBookMenu: false,
        overlay: null,
      });
    }
    if (filter !== "comm") onFilter("comm");
    onHome();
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
    setCommunityOpen(false);
    setProfileOpen(false);
    setProfileEditing(false);
  }, []);

  const closeProfilePanel = useCallback(() => {
    setProfileOpen(false);
    setProfileEditing(false);
    popNavIfTop((top) => top.overlay?.kind === "profile");
  }, [popNavIfTop]);

  const closePinPickerPanel = useCallback(() => {
    setPinPickerOpen(false);
    popNavIfTop((top) => top.overlay?.kind === "pinPicker");
  }, [popNavIfTop]);

  const closePayModal = useCallback(() => {
    if (payTimer.current) {
      clearTimeout(payTimer.current);
      payTimer.current = null;
    }
    setProcessing(false);
    setPay(null);
    popNavIfTop((top) => top.overlay?.kind === "pay");
  }, [popNavIfTop]);

  const closeIngredientsModal = useCallback((open: boolean) => {
    setIngredientsMenuOpen(open);
    if (open) {
      pushNav({ overlay: { kind: "ingredientsMenu" } });
    } else {
      popNavIfTop((top) => top.overlay?.kind === "ingredientsMenu");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [popNavIfTop]);

  const closeSaveDialogModal = useCallback((open: boolean) => {
    setSaveDialogOpen(open);
    if (open) {
      pushNav({ overlay: { kind: "saveDialog" } });
    } else {
      popNavIfTop((top) => top.overlay?.kind === "saveDialog");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [popNavIfTop]);

  // A tap anywhere off the profile puts it away, the way a panel should behave.
  useEffect(() => {
    if (!profileOpen) return;
    const onOutside = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      // A control that its own click removed is still part of the panel.
      if (!target.isConnected) return;
      if (target.closest(".profile-page") || target.closest(".profile-button")) return;
      closeProfilePanel();
    };
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("click", onOutside);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("click", onOutside);
    };
  }, [profileOpen, closeProfilePanel]);

  // A tap outside the picker puts it away, the same as a tap on its × .
  useEffect(() => {
    if (!pinPickerOpen) return;
    const onOutside = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      // The picker itself and its own plus button are not "outside".
      if (target.closest(".custom-pin-picker") || target.closest(".sidebar-add-custom")) return;
      closePinPickerPanel();
    };
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("click", onOutside);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("click", onOutside);
    };
  }, [pinPickerOpen, closePinPickerPanel]);

  // The app opens on the Recipes book, whatever screen it was left on. The phone keeps
  // the page alive, so a long absence puts the book in front again. A short absence
  // keeps your place, so a share sheet or a call does not lose a drink.
  const AWAY_BEFORE_RESET = 5 * 60 * 1000;
  const hiddenAtRef = useRef<number | null>(null);
  const drinkListRef = useRef<HTMLDivElement | null>(null);
  const communityBoardRef = useRef<HTMLDivElement | null>(null);
  // The book's category menu, which scrolls on a short phone.
  const bookMenuRef = useRef<HTMLDivElement | null>(null);
  // The bubble to focus when the drinks screen closes, and whether to move focus.
  const lastCategoryLabelRef = useRef<string | null>(null);
  const restoreCategoryFocusRef = useRef(false);
  // True while the builder holds a drink: the start rule must not throw it away.
  const buildingRef = useRef(false);
  const noteBuilding = useCallback((building: boolean) => {
    buildingRef.current = building;
  }, []);
  const resetToRecipesRef = useRef<() => void>(() => {});

  // The community board wears the same dock: its bubbles grow as they cross the
  // middle of the board, and the board only docks while it scrolls.
  useEffect(() => {
    const box = communityBoardRef.current;
    if (!box) return;
    return attachDock(box, ".community-made-row");
    // The board mounts when the screen opens and re-ranks, so the dock starts again.
  }, [communityOpen, communitySort, communityShown]);

  // The category honeycomb scrolls too, so it wears the same lens: its bubbles grow
  // as they cross the middle of the menu.
  useEffect(() => {
    if (!allDrinksOpen || bookListOpen || communityOpen) return;
    const box = bookMenuRef.current;
    if (!box) return;
    return attachDock(box, ".category-chip-wrap");
  }, [allDrinksOpen, bookListOpen, communityOpen]);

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

  // Moving to another address drops any saved-drink view, and an external deep link opens that drink.
  useEffect(() => {
    setOwnDrinkId(null);
    const expected = navStackRef.current[navSeqRef.current];
    if (!showsPlayground(drinkId)) {
      setSelectedMadeDrink(null);
      setAllDrinksOpen(false);
      setCommunityOpen(false);
    } else if (expected && expected.drinkId !== drinkId) {
      setSelectedMadeDrink(null);
    }
  }, [drinkId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setSideOpen(false);
      setListOpen(false);
      if (customDrinkToUnpin || recipeToUnpin) {
        setCustomDrinkToUnpin(null);
        setRecipeToUnpin(null);
        popNavIfTop((top) => top.overlay?.kind === "unpinCustom" || top.overlay?.kind === "unpinRecipe");
        return;
      }
      if (pinPickerOpen) {
        closePinPickerPanel();
        return;
      }
      if (pay) {
        closePayModal();
        return;
      }
      if (profileOpen) {
        closeProfilePanel();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [customDrinkToUnpin, recipeToUnpin, pinPickerOpen, pay, profileOpen, closePinPickerPanel, closePayModal, closeProfilePanel, popNavIfTop]);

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
      if (bookGatherTimer.current) clearTimeout(bookGatherTimer.current);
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
      pushNav({ overlay: { kind: "unpinCustom", drink } });
      return;
    }
    togglePinnedCustomDrink(drink.id);
  };

  const requestUnpinRecipe = (target: { id: string; name: string }) => {
    setRecipeToUnpin(target);
    pushNav({ overlay: { kind: "unpinRecipe", recipe: target } });
  };

  const closeUnpinRecipe = () => {
    setRecipeToUnpin(null);
    popNavIfTop((top) => top.overlay?.kind === "unpinRecipe");
  };

  const closeUnpinCustomDrink = () => {
    setCustomDrinkToUnpin(null);
    popNavIfTop((top) => top.overlay?.kind === "unpinCustom");
  };

  const confirmUnpinRecipe = () => {
    if (!recipeToUnpin) return;
    togglePinnedRecipe(recipeToUnpin.id);
    closeUnpinRecipe();
  };

  const confirmUnpinCustomDrink = () => {
    if (!customDrinkToUnpin) return;
    togglePinnedCustomDrink(customDrinkToUnpin.id);
    closeUnpinCustomDrink();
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
    pushNav({ overlay: { kind: "pay", mode } });
  };

  const confirmPay = () => {
    const mode = pay;
    // Simulated checkout: no billing provider, purchases are stored locally.
    const communityPurchase = communityDetailDrink;
    const id = communityPurchase?.id ?? recipe.id;
    setProcessing(true);
    payTimer.current = setTimeout(() => {
      payTimer.current = null;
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
      if (mode !== "sub" && communityPurchase) downloadCommunityDrink(communityPurchase);
      setPay(null);
      setProcessing(false);
      popNavIfTop((top) => top.overlay?.kind === "pay");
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
      ...customCategories.map((category) => ({ id: category.id, label: category.label, paid: false, sub: "Yours" })),
    ],
    [customCategories, hiddenCategories],
  );
  // Tapping a category bubble extends or collapses its drinks inline right under its row.
  const openBookCategory = (id: string) => {
    const option = allFilters.find((filterOption) => filterOption.id === id);
    if ((option?.paid || option?.locked) && !access.unlocked) {
      chooseFilter(id);
      return;
    }
    cancelBookGather();
    if (id !== "comm" && bookListOpen && bookFilter === id) {
      returnToCategories(bookFilter, true);
      const popped = popNavIfTop(
        (top, prev) => top.screen === "book" && top.bookListOpen && Boolean(prev && prev.screen === "book" && !prev.bookListOpen),
      );
      if (!popped) {
        pushNav({
          screen: "book",
          filter: "all",
          bookListOpen: false,
          drinkId: PLAYGROUND_DRINK,
          selectedMadeDrink: null,
          openedFromCommunity: false,
          openedFromBook: false,
          openedFromBookMenu: false,
          overlay: null,
        });
      }
      return;
    }
    if (id === "all") {
      setRecipeSearch("");
      setListOpen(false);
      setPinPickerOpen(false);
      closeCommunity();
      openBook();
      lastCategoryLabelRef.current = option?.label ?? null;
      setBookListOpen(true);
      setSelectedMadeDrink(null);
      setOpenedFromCommunity(false);
      setOpenedFromBook(false);
      setOpenedFromBookMenu(false);
      setOwnDrinkId(PLAYGROUND_DRINK);
      setOwnFilter("all");
      pushNav({
        screen: "book",
        filter: "all",
        bookListOpen: true,
        drinkId: PLAYGROUND_DRINK,
        selectedMadeDrink: null,
        openedFromCommunity: false,
        openedFromBook: false,
        openedFromBookMenu: false,
        overlay: null,
      });
      if (activeFilter !== "all") onFilter("all");
      if (!showsPlayground(activeDrinkId)) onHome();
      return;
    }
    chooseFilter(id);
    if (id !== "comm") {
      lastCategoryLabelRef.current = option?.label ?? null;
      setBookListOpen(true);
    }
  };
  // Restore focus to the category bubble when collapsed via its internal close button.
  useEffect(() => {
    if (bookListOpen) return;
    if (!restoreCategoryFocusRef.current) return;
    restoreCategoryFocusRef.current = false;
    const chips = Array.from(document.querySelectorAll<HTMLElement>(".all-drinks-bubbles .chip"));
    chips.find((chip) => chip.getAttribute("aria-label") === lastCategoryLabelRef.current)?.focus();
  }, [bookListOpen]);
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
    // The new bubble stays on the honeycomb menu, ready to open with a tap.
    setListOpen(false);
    setBookListOpen(false);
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
      openBook();
      onFilter("all");
    }
  };

  // A fresh category starts with an empty search, so nothing looks missing.
  const chooseFilter = (id: string) => {
    cancelBookGather();
    setRecipeSearch("");
    const selectedFilter = allFilters.find((filterOption) => filterOption.id === id);
    // A paid or locked category opens the offer, not a list, keeping the current screen behind it.
    if ((selectedFilter?.paid || selectedFilter?.locked) && !access.unlocked) {
      setSideOpen(false);
      setListOpen(false);
      openPay("sub");
      return;
    }
    if (id === "comm") {
      setListOpen(false);
      setSideOpen(false);
      setPinPickerOpen(false);
      setAllDrinksOpen(false);
      setBookListOpen(false);
      setSelectedMadeDrink(null);
      setOpenedFromCommunity(false);
      setOpenedFromBook(false);
      setOpenedFromBookMenu(false);
      setProfileOpen(false);
      setProfileEditing(false);
      setCommunityOpen(true);
      setOwnDrinkId(PLAYGROUND_DRINK);
      setOwnFilter("comm");
      pushNav({
        screen: "community",
        filter: "comm",
        bookListOpen: false,
        drinkId: PLAYGROUND_DRINK,
        selectedMadeDrink: null,
        openedFromCommunity: false,
        openedFromBook: false,
        openedFromBookMenu: false,
        overlay: null,
      });
      if (id !== activeFilter) onFilter(id);
      if (!showsPlayground(activeDrinkId)) onHome();
      return;
    }
    if (!FILTERS.some((option) => option.id === id)) {
      // A category of your own opens its own drinks screen.
      setListOpen(false);
      setPinPickerOpen(false);
      closeCommunity();
      openBook();
      setBookListOpen(true);
      setSelectedMadeDrink(null);
      setOpenedFromCommunity(false);
      setOpenedFromBook(false);
      setOpenedFromBookMenu(false);
      setOwnDrinkId(PLAYGROUND_DRINK);
      setOwnFilter(id);
      pushNav({
        screen: "book",
        filter: id,
        bookListOpen: true,
        drinkId: PLAYGROUND_DRINK,
        selectedMadeDrink: null,
        openedFromCommunity: false,
        openedFromBook: false,
        openedFromBookMenu: false,
        overlay: null,
      });
      if (id !== activeFilter) onFilter(id);
      if (!showsPlayground(activeDrinkId)) onHome();
      return;
    }
    if (id === "all") {
      // The rail's Recipes button always opens or returns to the collapsed Recipes category menu.
      setListOpen(false);
      setPinPickerOpen(false);
      closeCommunity();
      openBook();
      setBookListOpen(false);
      setSelectedMadeDrink(null);
      setOpenedFromCommunity(false);
      setOpenedFromBook(false);
      setOpenedFromBookMenu(false);
      setOwnDrinkId(PLAYGROUND_DRINK);
      setOwnFilter(id);
      pushNav({
        screen: "book",
        filter: id,
        bookListOpen: false,
        drinkId: PLAYGROUND_DRINK,
        selectedMadeDrink: null,
        openedFromCommunity: false,
        openedFromBook: false,
        openedFromBookMenu: false,
        overlay: null,
      });
      if (id !== activeFilter) onFilter(id);
      if (!showsPlayground(activeDrinkId)) onHome();
      return;
    }
    if (allDrinksOpen) {
      // A category opens its drinks screen under the category bubble.
      setListOpen(false);
      setPinPickerOpen(false);
      setBookListOpen(true);
      setOwnDrinkId(PLAYGROUND_DRINK);
      setOwnFilter(id);
      pushNav({
        screen: "book",
        filter: id,
        bookListOpen: true,
        drinkId: PLAYGROUND_DRINK,
        selectedMadeDrink: null,
        openedFromCommunity: false,
        openedFromBook: false,
        openedFromBookMenu: false,
        overlay: null,
      });
      onFilter(id);
      return;
    }
    if (customOpen) {
      setSideOpen(false);
      setListOpen(false);
      setPinPickerOpen(false);
      setIngredientsMenuOpen(false);
      setSaveDialogOpen(false);
      openBook();
      setBookListOpen(true);
      setOwnDrinkId(PLAYGROUND_DRINK);
      setOwnFilter(id);
      pushNav({
        screen: "book",
        filter: id,
        bookListOpen: true,
        drinkId: PLAYGROUND_DRINK,
        selectedMadeDrink: null,
        openedFromCommunity: false,
        openedFromBook: false,
        openedFromBookMenu: false,
        overlay: null,
      });
      onFilter(id);
      window.scrollTo(0, 0);
      return;
    }
    if (id === activeFilter) {
      setListOpen((open) => !open);
      return;
    }
    setListOpen(true);
    setOwnFilter(id);
    onFilter(id);
  };

  // The phone's back step closes one open layer, the top layer first. It does not use
  // the page history, so it still works after the app is reopened on a drink.
  // The first window of a side menu category has no layer: there, back leaves the app.
  const closeDrinkRef = useRef<() => void>(() => {});
  closeDrinkRef.current = () => {
    if (openedFromCommunity || activeFilter === "comm") {
      returnToCommunity();
      return;
    }
    if (openedFromBook) {
      returnToBook();
      return;
    }
    setSelectedMadeDrink(null);
    setOwnDrinkId(PLAYGROUND_DRINK);
    popNavIfTop((top) => top.screen === "drink");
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
        closeUnpinCustomDrink();
        closeUnpinRecipe();
      },
      clear: () => {
        setCustomDrinkToUnpin(null);
        setRecipeToUnpin(null);
      },
    },
    {
      open: pinPickerOpen,
      close: () => closePinPickerPanel(),
      clear: () => setPinPickerOpen(false),
    },
    {
      open: Boolean(pay),
      close: () => closePayModal(),
      clear: () => setPay(null),
    },
    {
      open: saveDialogOpen,
      close: () => closeSaveDialogModal(false),
      clear: () => setSaveDialogOpen(false),
    },
    {
      open: ingredientsMenuOpen,
      close: () => closeIngredientsModal(false),
      clear: () => setIngredientsMenuOpen(false),
    },
    { open: profileEditing, close: () => setProfileEditing(false) },
    { open: sideOpen, close: () => setSideOpen(false) },
    {
      open: profileOpen,
      close: () => closeProfilePanel(),
      clear: () => {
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
        setOwnDrinkId(PLAYGROUND_DRINK);
        setOpenedFromBook(false);
        setOpenedFromBookMenu(false);
        setOpenedFromCommunity(false);
      },
    },
    {
      // A category's drinks sit above the honeycomb menu, so back returns to it.
      open: allDrinksOpen && bookListOpen && !communityOpen,
      close: () => {
        returnToCategories(bookFilter, false);
        popNavIfTop(
          (top, prev) => top.screen === "book" && top.bookListOpen && Boolean(prev && prev.screen === "book" && !prev.bookListOpen),
        );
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

  // Unified browser back-swipe (popstate) restoration for all screens, expanded categories, drinks, and overlays.
  const applyPopStateRef = useRef<(event: PopStateEvent) => void>(() => {});
  applyPopStateRef.current = (event: PopStateEvent) => {
    if (pendingBackStepsRef.current > 0) {
      pendingBackStepsRef.current -= 1;
      return;
    }
    const incoming = (event.state as { __pourNav?: PourNavSnapshot } | null)?.__pourNav;
    if (!incoming || incoming.sessionId !== navSessionIdRef.current) {
      const closed = closeLayerRef.current();
      if (closed) navSeqRef.current = Math.max(0, navSeqRef.current - 1);
      return;
    }
    const prevScreen = currentDraftRef.current.screen;
    const prevFilter = currentDraftRef.current.filter;
    const prevBookListOpen = currentDraftRef.current.bookListOpen;
    const prevOverlay = currentDraftRef.current.overlay;
    navSeqRef.current = incoming.seq;
    navStackRef.current[incoming.seq] = incoming;
    setSideOpen(false);
    setListOpen(false);
    // Clear any in-flight pay timer if back-swipe dismissed checkout.
    if (payTimer.current && incoming.overlay?.kind !== "pay") {
      clearTimeout(payTimer.current);
      payTimer.current = null;
      setProcessing(false);
    }
    setCustomDrinkToUnpin(incoming.overlay?.kind === "unpinCustom" ? incoming.overlay.drink : null);
    setRecipeToUnpin(incoming.overlay?.kind === "unpinRecipe" ? incoming.overlay.recipe : null);
    setPinPickerOpen(incoming.overlay?.kind === "pinPicker");
    setPay(incoming.overlay?.kind === "pay" ? incoming.overlay.mode : null);
    setProfileOpen(incoming.overlay?.kind === "profile");
    setProfileEditing(false);
    setSaveDialogOpen(incoming.overlay?.kind === "saveDialog");
    setIngredientsMenuOpen(incoming.overlay?.kind === "ingredientsMenu");

    // Collapsing an inline category on the Recipes book plays the smooth gather animation.
    if (
      prevScreen === "book" &&
      prevBookListOpen &&
      !prevOverlay &&
      incoming.screen === "book" &&
      !incoming.bookListOpen &&
      !incoming.overlay
    ) {
      setOwnFilter(incoming.filter);
      setOwnDrinkId(incoming.drinkId);
      setSelectedMadeDrink(null);
      setOpenedFromCommunity(false);
      setOpenedFromBook(false);
      setOpenedFromBookMenu(false);
      setCommunityOpen(false);
      setAllDrinksOpen(true);
      returnToCategories(prevFilter, false);
      return;
    }

    cancelBookGather();
    setBookGathering(false);
    setCommunityOpen(incoming.screen === "community");
    setAllDrinksOpen(incoming.screen === "book");
    setBookListOpen(incoming.bookListOpen);
    setOwnFilter(incoming.filter);
    setOwnDrinkId(incoming.drinkId);
    setSelectedMadeDrink(incoming.selectedMadeDrink);
    setOpenedFromCommunity(incoming.openedFromCommunity);
    setOpenedFromBook(incoming.openedFromBook);
    setOpenedFromBookMenu(incoming.openedFromBookMenu);
    if (incoming.screen === "book" && !incoming.bookListOpen) {
      setRecipeSearch("");
    }
  };
  useEffect(() => {
    const onPopState = (event: PopStateEvent) => applyPopStateRef.current(event);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // A long absence puts the Recipes book in front again.
  resetToRecipesRef.current = () => {
    // A drink is on the bench: keep it. A purchase in front stays too.
    if (buildingRef.current || pay) return;
    // The book is in front and nothing covers it: nothing to do.
    if (showingBook && !layersAbove.some((layer) => layer.open)) return;
    for (const layer of layersAbove) (layer.clear ?? layer.close)();
    cancelBookGather();
    setProcessing(false);
    setCommunityOpen(false);
    setListOpen(false);
    setBookListOpen(false);
    setRecipeSearch("");
    setOwnDrinkId(PLAYGROUND_DRINK);
    setOwnFilter("all");
    openBook();
    replaceNav({
      screen: "book",
      filter: "all",
      bookListOpen: false,
      drinkId: PLAYGROUND_DRINK,
      selectedMadeDrink: null,
      openedFromCommunity: false,
      openedFromBook: false,
      openedFromBookMenu: false,
      overlay: null,
    });
    // One replace, so the address matches the book and no back step is added.
    if (onRecipes) onRecipes();
    else {
      if (!showsPlayground(activeDrinkId)) onHome();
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
    cancelBookGather();
    const fromCommunity = communityOpen || (recipeOpen && openedFromCommunity);
    const fromBook = (!communityOpen && allDrinksOpen) || (recipeOpen && openedFromBook);
    const fromBookMenu = !communityOpen && allDrinksOpen && !bookListOpen;
    const personal = personalMadeDrinks.find((item) => item.id === id);
    if (personal) {
      const isBoozy = characterOfRecipe(savedDrinkToRecipe(personal)).boozy;
      openMadeDrink(personal, !isBoozy);
      return;
    }
    const selectedRecipe = RECIPES.find((item) => item.id === id);
    // Community and Seasonal drinks ask for Pour Plus before the glass shows.
    if (selectedRecipe && !access.unlocked && needsSubscription(selectedRecipe) && !isBoughtCommunityDrink(selectedRecipe.id)) {
      setListOpen(false);
      openPay("sub");
      return;
    }
    // A free drink opens for anyone, with no one-off price asked for.
    if (selectedRecipe?.free) keepFreeDrink(id);
    setOpenedFromCommunity(fromCommunity);
    setOpenedFromBook(fromBook);
    setOpenedFromBookMenu(fromBookMenu);
    setAllDrinksOpen(false);
    setSideOpen(false);
    setListOpen(false);
    setPinPickerOpen(false);
    setIngredientsMenuOpen(false);
    setSaveDialogOpen(false);
    setCommunityOpen(false);
    setSelectedMadeDrink(null);
    setOwnDrinkId(id);
    store("pourMin", "1");
    setMin(true);
    pushNav({
      screen: "drink",
      filter: activeFilter,
      bookListOpen,
      drinkId: id,
      selectedMadeDrink: null,
      openedFromCommunity: fromCommunity,
      openedFromBook: fromBook,
      openedFromBookMenu: fromBookMenu,
      overlay: null,
    });
    onPick(id);
    window.scrollTo(0, 0);
  };

  const openMadeDrink = (drink: CommunityMadeDrink, allowFree = false, replaceProfile = false) => {
    if (!allowFree && !access.unlocked) {
      openPay("sub");
      return;
    }
    cancelBookGather();
    const fromCommunity = communityOpen || (recipeOpen && openedFromCommunity);
    const fromBook = (!communityOpen && allDrinksOpen) || (recipeOpen && openedFromBook);
    setOpenedFromCommunity(fromCommunity);
    setOpenedFromBook(fromBook);
    setOpenedFromBookMenu(false);
    setSelectedMadeDrink(drink);
    setOwnDrinkId(PLAYGROUND_DRINK);
    setAllDrinksOpen(false);
    setSideOpen(false);
    setPinPickerOpen(false);
    setIngredientsMenuOpen(false);
    setSaveDialogOpen(false);
    closeCommunity();
    const draft: PourNavDraft = {
      screen: "drink",
      filter: activeFilter,
      bookListOpen,
      drinkId: PLAYGROUND_DRINK,
      selectedMadeDrink: drink,
      openedFromCommunity: fromCommunity,
      openedFromBook: fromBook,
      openedFromBookMenu: false,
      overlay: null,
    };
    if (replaceProfile) replaceNav(draft);
    else pushNav(draft);
    if (!showsPlayground(activeDrinkId)) onHome();
    window.scrollTo(0, 0);
  };

  // A profile row closes the panel and opens its drink in one tap.
  const openDrinkFromProfile = (drink: CommunityMadeDrink) => {
    setProfileOpen(false);
    setProfileEditing(false);
    const replacingProfile = navStackRef.current[navSeqRef.current]?.overlay?.kind === "profile";
    openMadeDrink(drink, false, replacingProfile);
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
      const saved = communityDrinkFromRecipe(r);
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
  // way the board opens with ten and takes twenty-five more as it is asked.
  const communityOrdered =
    communitySort === "recent" ? communityRecent : communitySort === "downloaded" ? communityDownloaded : communityLoved;
  // A drink you bought is yours, so it leaves the board: the board lists only what is
  // still out there to get. A drink you shared yourself stays, since it was not bought.
  const communityListed = communityOrdered.filter((entry) => !isBoughtCommunityDrink(entry.id));
  const communityBoard = communityListed.slice(0, communityShown);

  // The community drinks you bought join the book, in their own category.
  const purchasedBookRecipes = useMemo(
    () => RECIPES.filter((drink) => drink.cat === "comm" && isBoughtCommunityDrink(drink.id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [access.owned, downloadedDrinks],
  );
  // The book holds the drinks that come with Pour, the community drinks you bought,
  // plus the drinks you save yourself.
  const bookRecipes = useMemo(
    () => [
      ...RECIPES.filter((drink) => FREE_DRINK_IDS.has(drink.id)),
      ...purchasedBookRecipes,
      ...personalMadeDrinks.map((drink) => savedDrinkToRecipe(drink)),
    ],
    [personalMadeDrinks, purchasedBookRecipes],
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
  const rawBookFilter =
    activeFilter === "comm" || activeFilter === "alc" || (activeOption?.locked && !access.unlocked)
      ? "all"
      : activeFilter;
  const bookFilter = bookGathering && gatheringFilter ? gatheringFilter : rawBookFilter;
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
    if (bookFilter === "purchased") return purchasedBookRecipes;
    if (BOOK_EMPTY_CATEGORIES.has(bookFilter)) {
      return bookRecipes.filter((item) => matchesFilter(item, bookFilter) && isVisible(item.id));
    }
    return bookRecipes.filter((item) => matchesFilter(item, bookFilter) && isVisible(item.id));
  }, [bookRecipes, customCategory, bookFilter, removedRecipeIds, seasonalNow, purchasedBookRecipes]);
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
  // The bubble at the top of a category's drinks screen mirrors its menu chip.
  const bookCategoryOption = allFilters.find((option) => option.id === bookFilter);
  const bookCategoryLabel = customCategory?.label ?? bookCategoryOption?.label ?? "All drinks";
  const bookCategorySub = customCategory ? "Yours" : bookCategoryOption?.sub ?? "Every recipe";
  // The book's honeycomb, split around the drink list that sits between Sweet and Sodas.
  const bookBubbles = allFilters
    .filter((f) => !f.paid)
    // Purchased shows only once the reader has bought a community drink.
    .filter((f) => f.id !== "purchased" || purchasedBookRecipes.length > 0);
  const renderBookBubble = (f: (typeof FILTERS)[number]) => {
    const mine = !f.builtin;
    const count = mine ? customCategories.find((c) => c.id === f.id)?.members.length ?? 0 : 0;
    const isExpanded = bookListOpen && !bookGathering && bookFilter === f.id;
    return (
      <div key={f.id} className={mine ? "category-chip-wrap mine" : "category-chip-wrap"}>
        <button
          type="button"
          className="chip"
          aria-label={f.label}
          title={f.locked && !access.unlocked ? `${f.label} · Pour Plus required` : f.label}
          aria-pressed={isExpanded}
          aria-expanded={isExpanded}
          onClick={() => openBookCategory(f.id)}
        >
          <span className="category-icon">
            {mine ? <StarIcon filled /> : <CategoryIcon category={f.id} />}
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
          </span>
          <span className="category-text">
            <span className="category-label">{f.label}</span>
            <span className="category-sub">{f.sub}</span>
          </span>
          {mine ? <span className="category-count">{count}</span> : null}
          <span className="category-chevron" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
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
  };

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
          if (e.target === e.currentTarget) closePayModal();
        }}
      >
        <div className="mbox">
          <h2 id="pay-title">{subscription ? "Pour Plus" : communityDetailDrink?.name ?? recipe.name}</h2>
          <p className="price">
            {subscription ? SUBSCRIPTION_PRICE : SINGLE_RECIPE_PRICE}{" "}
            <small>{subscription ? "per month" : "one time"}</small>
          </p>
          <p className="mmsg">
            {subscription
              ? `Unlock every alcoholic recipe and the community board. Community downloads are ${SINGLE_RECIPE_PRICE} each. Cancel any time. `
              : communityDetailDrink
                ? "Buy this community drink once to see its steps and ingredients, and keep it in your downloads. "
                : "Keep this recipe for good. "}
            This is a demo checkout, so no real payment is taken.
          </p>
          <div className="mrow">
            <button type="button" className="chip" onClick={closePayModal}>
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
          className="community-screen"
          role="region"
          aria-labelledby="community-title"
        >
          <div className="community-menu">
            <button
              type="button"
              className={profileOpen ? "profile-button profile-button-corner active" : "profile-button profile-button-corner"}
              onClick={() => {
                if (profileOpen) {
                  closeProfilePanel();
                } else {
                  setProfileEditing(false);
                  setProfileOpen(true);
                  pushNav({ overlay: { kind: "profile" } });
                }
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
                    <div><dt>Purchased</dt><dd>{downloadedDrinks.length}</dd></div>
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
                  <h3 id="profile-downloaded-title">Purchased drinks</h3>
                  <p className="community-section-note">Mixes you bought from the community. Open one to make it. A purchase stays in your book.</p>
                  {downloadedDrinks.length > 0 ? (
                    <ul className="profile-shelf-list profile-downloaded-list">
                      {downloadedDrinks.map((drink) => (
                        <li key={drink.id} className="profile-shelf-item profile-purchased-item">
                          <button type="button" className="profile-shelf-row" onClick={() => openDrinkFromProfile(drink)}>
                            <strong>{drink.name}</strong>
                            <small>{drink.method === "shake" ? "Shaken" : "Stirred"} · {drink.glass} · {drink.totalOz} oz{drink.by ? ` · Shared by ${drink.by}` : ""}</small>
                            <span className="profile-shelf-ingredients">{savedIngredientSummary(drink)}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="community-empty">Nothing purchased yet. Buy a community drink for {SINGLE_RECIPE_PRICE} to keep it here.</p>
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
                  onClick={closeProfilePanel}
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
              <div className="community-recipes" ref={communityBoardRef}>
                {communityBoard.map((entry, index) => {
                  const liked = likedDrinks.includes(entry.id);
                  const downloaded = downloadedDrinks.some((kept) => kept.id === entry.id);
                  const owned = downloaded || entry.by === "You" || access.owned.includes(entry.id);
                  // A bought drink shows no download button, even if its row is shown.
                  const bought = isBoughtCommunityDrink(entry.id);
                  const by = entry.by ?? "a guest";
                  return (
                    <div key={entry.id} className="community-made-row community-top-row">
                      <button
                        type="button"
                        className="community-recipe community-top-recipe"
                        aria-pressed={entry.id === recipe.id}
                        aria-label={`${index + 1}. ${entry.name}, shared by ${by}. ${entry.detail}`}
                        title={`${entry.name} · ${by} · ${entry.detail}`}
                        onClick={entry.open}
                      >
                        <span className="community-rank" aria-hidden="true">{index + 1}</span>
                        <span className="community-bubble-head">
                          <span
                            className="community-avatar"
                            aria-hidden="true"
                            style={{
                              background: `oklch(0.87 0.055 ${handleHue(by)})`,
                              color: `oklch(0.33 0.05 ${handleHue(by)})`,
                            }}
                          >
                            {handleInitials(by)}
                          </span>
                          {entry.locked ? <LockIcon /> : null}
                        </span>
                        <strong className="community-name">{entry.name}</strong>
                        <span className="community-user">{by}</span>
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
                        {bought ? null : (
                        <button
                          type="button"
                          className={downloaded ? "download-drink selected" : owned ? "download-drink" : "download-drink locked"}
                          aria-pressed={downloaded}
                          aria-label={
                            downloaded
                              ? `Remove ${entry.name} from downloaded drinks`
                              : owned
                                ? `Download ${entry.name}`
                                : `Buy ${entry.name} for ${SINGLE_RECIPE_PRICE}`
                          }
                          title={downloaded ? "On your shelf" : owned ? "Download to your shelf" : `Buy for ${SINGLE_RECIPE_PRICE} to download`}
                          onClick={() => {
                            if (downloaded) removeDownloadedDrink(entry.id);
                            else if (owned) downloadCommunityDrink(entry);
                            else entry.open();
                          }}
                        >
                          {owned ? <DownloadIcon /> : <LockIcon />}
                          <span>{downloadsFor(entry)}</span>
                        </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {/* The last row of the board, so it comes into view only at the end
                    of the drinks the board holds now. */}
                {communityListed.length > communityShown ? (
                  <button type="button" className="community-more" onClick={showMoreCommunityDrinks}>
                    Show more
                  </button>
                ) : null}
              </div>
            </section>
          </div>
        </div>
      ) : null}

      {allDrinksOpen ? (() => {
        const expandedIndex = bookListOpen ? bookBubbles.findIndex((option) => option.id === bookFilter) : -1;
        const expandedPanel =
          bookListOpen && expandedIndex >= 0 ? (
            <section
              className={bookGathering ? "book-expanded-panel gathering" : "book-expanded-panel"}
              aria-labelledby="book-category-title"
            >
              <div className="book-expanded-head">
                <h2 id="book-category-title" className="book-expanded-title">
                  {bookCategoryLabel}
                </h2>
                <span className="book-expanded-count">
                  {foundRecipes.length} {foundRecipes.length === 1 ? "drink" : "drinks"}
                </span>
              </div>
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
                  placeholder={`Search ${bookCategoryLabel.toLowerCase()} by name`}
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
              {bookFilter === "seasonal" ? (
                <p className="category-note">
                  {`${seasonalPeriodAt(seasonalNow)?.label ?? "Seasonal"} drinks.`}
                </p>
              ) : null}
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
                    ? "Nothing filed here yet."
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
              <div
                className={bookGathering ? "community-recipes all-drink-recipes gathering" : "community-recipes all-drink-recipes"}
                ref={drinkListRef}
              >
                {/* Locked drinks sink, and the free app's own stay at the top of Healthy,
                    Sweet and Boozy. */}
                {[...foundRecipes]
                  .sort(
                    (a, b) =>
                      Number(isLocked(a, access)) - Number(isLocked(b, access)) ||
                      Number(!DEFAULT_RECIPE_IDS.has(a.id)) - Number(!DEFAULT_RECIPE_IDS.has(b.id)) ||
                      a.name.localeCompare(b.name),
                  )
                  .map((r, index) => {
                    const isFavorite = favoriteDrinkIds.includes(r.id);
                    return (
                      <div
                        key={r.id}
                        className="all-drink-entry"
                        data-recipe-id={r.id}
                        style={{ animationDelay: `${Math.min(index, 9) * 20}ms` }}
                      >
                        <button
                          type="button"
                          className="community-recipe all-drink-recipe"
                          aria-pressed={r.id === recipe.id}
                          onClick={() => choose(r.id)}
                        >
                          <span className="all-drink-glass">
                            <DrinkGlassIcon glass={r.glass} />
                          </span>
                          <span className="community-recipe-copy">
                            <strong>{r.name}</strong>
                            <small>
                              {r.glass} · {drinkKind(r)}
                            </small>
                          </span>
                          {isLocked(r, access) ? (
                            <span className="lkf">
                              <LockIcon size={10} strokeWidth={2.2} />
                            </span>
                          ) : null}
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
                          {KEPT_RECIPE_IDS.has(r.id) || isBoughtCommunityDrink(r.id) ? (
                            // It comes with Pour, with the open season, or it was bought: nothing to remove.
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
            </section>
          ) : null;

        let bubbleSections: ReactNode;
        if (expandedIndex < 0) {
          bubbleSections = (
            <>
              <div className="all-drinks-bubbles">{bookBubbles.map(renderBookBubble)}</div>
            </>
          );
        } else {
          const tripletStart = Math.floor(expandedIndex / 3) * 3;
          const posInTriplet = expandedIndex % 3;
          if (posInTriplet < 2) {
            const rowEnd = Math.min(tripletStart + 2, bookBubbles.length);
            const hasThird = rowEnd < bookBubbles.length;
            const afterTriplet = rowEnd + 1;
            bubbleSections = (
              <>
                <div className="all-drinks-bubbles">
                  {bookBubbles.slice(0, rowEnd).map(renderBookBubble)}
                </div>
                {expandedPanel}
                {hasThird ? (
                  <div className="all-drinks-bubbles">
                    {bookBubbles.slice(rowEnd, afterTriplet).map(renderBookBubble)}
                  </div>
                ) : null}
                {afterTriplet < bookBubbles.length ? (
                  <div className="all-drinks-bubbles">
                    {bookBubbles.slice(afterTriplet).map(renderBookBubble)}
                  </div>
                ) : null}
              </>
            );
          } else {
            const splitAt = expandedIndex + 1;
            bubbleSections = (
              <>
                <div className="all-drinks-bubbles">
                  {bookBubbles.slice(0, splitAt).map(renderBookBubble)}
                </div>
                {expandedPanel}
                {splitAt < bookBubbles.length ? (
                  <div className="all-drinks-bubbles">
                    {bookBubbles.slice(splitAt).map(renderBookBubble)}
                  </div>
                ) : null}
              </>
            );
          }
        }

        return (
          <div className="all-drinks-inline">
            <div className="custom-screen">
              <div className={bookListOpen ? "custom-menu book-list-open" : "custom-menu"} ref={bookMenuRef}>
                <header className="custom-heading">
                  <p>Pour</p>
                  <h1 id="all-drinks-title">{bookHeading}</h1>
                  <span>Choose a category, then pick a recipe to make.</span>
                </header>
                <div className="all-drinks-filters" role="group" aria-label="Drink categories">
                  {bubbleSections}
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
                    <button
                      type="submit"
                      className="category-add"
                      disabled={!newCategoryName.trim()}
                      aria-label="Add this category"
                    >
                      Add
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        );
      })() : null}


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
            cancelBookGather();
            setSideOpen(false);
            setListOpen(false);
            setPinPickerOpen(false);
            closeCommunity();
            setAllDrinksOpen(false);
            setBookListOpen(false);
            setSelectedMadeDrink(null);
            setOpenedFromCommunity(false);
            setOpenedFromBook(false);
            setOpenedFromBookMenu(false);
            setOwnDrinkId(PLAYGROUND_DRINK);
            setOwnFilter("all");
            pushNav({
              screen: "playground",
              filter: "all",
              bookListOpen: false,
              drinkId: PLAYGROUND_DRINK,
              selectedMadeDrink: null,
              openedFromCommunity: false,
              openedFromBook: false,
              openedFromBookMenu: false,
              overlay: null,
            });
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
                      if (event.button === 0) startShortcutLongPress(() => requestUnpinRecipe({ id: entry.id, name: entry.name }));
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
                    onClick={() => requestUnpinRecipe({ id: entry.id, name: entry.name })}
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
              if (pinPickerOpen) {
                closePinPickerPanel();
              } else {
                setPinPickerOpen(true);
                pushNav({ overlay: { kind: "pinPicker" } });
              }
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
                          requestUnpinRecipe({ id: entry.id, name: entry.name });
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
              if (event.target === event.currentTarget) closeUnpinCustomDrink();
            }}
          >
            <section className="custom-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="custom-delete-title">
              <p className="custom-save-eyebrow">Sidebar shortcut</p>
              <h2 id="custom-delete-title">Remove {customDrinkToUnpin.name}?</h2>
              <p>This removes the shortcut from the left menu. Your saved drink will remain in your profile, under Saved drinks.</p>
              <div className="custom-delete-actions">
                <button type="button" className="chip" onClick={closeUnpinCustomDrink}>Keep drink</button>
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
              if (event.target === event.currentTarget) closeUnpinRecipe();
            }}
          >
            <section className="custom-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="recipe-delete-title">
              <p className="custom-save-eyebrow">Sidebar shortcut</p>
              <h2 id="recipe-delete-title">Remove {recipeToUnpin.name}?</h2>
              <p>This removes the shortcut from the left menu. The recipe stays in the Recipes book.</p>
              <div className="custom-delete-actions">
                <button type="button" className="chip" onClick={closeUnpinRecipe}>Keep it</button>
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
      {communityOpen || allDrinksOpen ? null : customOpen ? (
        // No book button: the playground is the home screen, so it has nothing to
        // browse back from. Leaving it is what the side rail's drink icons are for.
        <div className="custom-inline">
        <CustomDrinkLab
          key="custom-drink"
          onSavePersonal={savePersonalDrink}
          onShareCommunity={shareCustomDrink}
          isSubscriber={access.unlocked}
          onRequestSubscription={() => openPay("sub")}
          onBuildingChange={noteBuilding}
          ingredientsMenuOpen={ingredientsMenuOpen}
          onIngredientsMenuOpenChange={closeIngredientsModal}
          saveDialogOpen={saveDialogOpen}
          onSaveDialogOpenChange={closeSaveDialogModal}
        />
        </div>
      ) : (
        <>
      <p className="sub">{customRecipe ? "Follow the saved ingredients and steps." : "Add each ingredient and watch the glass fill."}</p>
      <div className="main">
        {customRecipe ? (
          <Maker
            key={customRecipe.id}
            recipe={customRecipe}
            oz={oz}
            onToggleOz={() => setOz(!oz)}
            communityLocked={communityRecipeLocked}
            onBuyCommunity={() => openPay("one")}
          />
        ) : isLocked(recipe, access) && !communityDetailOwned ? (
          // A community drink you bought opens at once; only an unbought one asks for Plus.
          <Locked recipe={recipe} onPay={openPay} onOpen={() => keepFreeDrink(recipe.id)} />
        ) : (
          <Maker
            key={recipe.id}
            recipe={recipe}
            oz={oz}
            onToggleOz={() => setOz(!oz)}
            communityLocked={communityRecipeLocked}
            onBuyCommunity={() => openPay("one")}
          />
        )}
      </div>
        </>
      )}
    </div>
  );
}
