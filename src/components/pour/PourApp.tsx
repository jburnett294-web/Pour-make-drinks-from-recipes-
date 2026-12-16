import { Fragment, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { createPortal } from "react-dom";
import { BookOpen, Hand, LogOut, Plus, Search, ShoppingBag, UserRound, Users } from "lucide-react";

import { SpeedPour, type SpeedPourBackHandler } from "../../../game/SpeedPour";

import {
  type Access,
  SUBSCRIPTION_PRICE,
  SUBSCRIPTION_REASON,
  fillPercent,
  formatQty,
  glassFor,
  isAlcoholic,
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
import { scalePoursToTarget, type PlannedDrink } from "@/lib/drink-builder";
import { CUSTOM_INGREDIENTS } from "@/lib/drink-catalogue";
import type {
  AssistantDrinkSnapshot,
  AssistantHistoryTurn,
  DrinkCharacter,
  MixologyAnswer,
} from "@/lib/assistant-types";
import { methodFor, stepsInGlass } from "@/lib/drink-rules";
import {
  GLASSES,
  glassById,
  glassEdgeAt,
  glassForStyle,
  glassStyleFor,
} from "@/lib/glasses";
import { GlassIcon, GlassOutline, glassStyle } from "@/components/pour/GlassShape";
import { DrinkRequest } from "@/components/pour/DrinkRequest";
import { ThemeSelect } from "@/components/pour/ThemeSelect";
import { AdvancedAssistantError, requestAdvancedAnswer } from "@/lib/advanced-assistant";
import { DEFAULT_FILTER, PLAYGROUND_DRINK, cleanSearch, showsPlayground } from "@/lib/pour-view";
import {
  buyMarketRecipe,
  buyShopItem,
  fetchFriends,
  fetchMyProfile,
  fetchUserProfile,
  fetchUsers,
  removeFriend,
  respondFriendRequest,
  saveCloudProfile,
  sendFriendRequest,
  claimPoints,
  claimScorePoints,
  cloudDrinksFromCache,
  cloudUser,
  fetchWallet,
  heartDrinkInCloud,
  recordDownloadInCloud,
  shareDrinkToCloud,
  signOut,
  type CloudDrink,
  type CloudFriends,
  type CloudPublicProfile,
} from "@/lib/cloud";
import {
  canAfford,
  loadGuestWallet,
  pointsShort,
  RECIPE_PRICE,
  saveGuestWallet,
  walletAfterBuy,
  walletAfterEarn,
  walletAfterScore,
  type EarnKind,
  type WalletInfo,
} from "@/lib/points";
import {
  CARBONATED,
  DIRTY_SODA_IDS,
  FREE_DRINK_IDS,
  GARNISHES,
  ICONIC_COCKTAIL_IDS,
  JUICE_IDS,
  RECIPES,
  type Recipe,
} from "@/lib/recipes";
import { CheersIcon, TogetherGame, type TogetherBackHandler } from "./Together";
import { BartenderAvatar } from "./BartenderAvatar";
import { BartenderCreator } from "./BartenderCreator";
import { loadProfileIcon, PROFILE_ICONS, ProfileIcon, saveProfileIcon, type ProfileIconId } from "./ProfileIcons";
import { PeopleDirectory } from "./PeopleDirectory";
import {
  flairById,
  loadBartenderLook,
  outfitById,
  saveBartenderLook,
  type BartenderLook,
  type FlairId,
  type OutfitId,
} from "@/lib/bartender";
import { PublicProfileCard } from "./PublicProfileCard";
import { ShopPanel } from "./ShopPanel";
import {
  findShopItem,
  GLASS_SKINS,
  glassSkinById,
  loadGlassSkin,
  loadProfileBio,
  loadProfileTheme,
  ownsLookItem,
  ownsShopItem,
  PROFILE_BIO_MAX,
  PROFILE_THEMES,
  profileThemeById,
  saveGlassSkin,
  saveProfileBio,
  saveProfileTheme,
  shopItemId,
  type GlassSkinId,
  type ProfileLook,
  type ProfileThemeId,
  type ShopItem,
} from "@/lib/shop";
import {
  derivedProfileFor,
  loadGuestFriends,
  nameFromHandle,
  normalizeHandle,
  relationshipFor,
  saveGuestFriends,
  type PersonProfile,
  type PublicProfileRecord,
  type Relationship,
} from "@/lib/social";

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
  { id: "alc", label: "Alcoholic", paid: true, builtin: true },
  // Community is a Pour Plus screen: the rail keeps its chip and asks for the subscription.
  { id: "comm", label: "Community", paid: true, builtin: true },
];
// These are screens and the built-in drink categories, so they cannot be taken away.
const LOCKED_FILTERS = new Set(["all", "comm", "healthy", "sweet", "boozy", "sodas", "juices", "seasonal"]);
// The sodas and the juices come with the free version, so they cannot be removed.
const DEFAULT_RECIPE_IDS = FREE_DRINK_IDS;
// A saved drink can go to these shelves, which come with Pour. Community,
// Alcoholic and Seasonal are screens or windows, not shelves.
const SAVE_BASE_CATEGORY_IDS = new Set(["healthy", "sweet", "sodas", "juices", "boozy"]);
/** The drinks that come with Pour: the free book and each seasonal window. None can be removed. */
const KEPT_RECIPE_IDS = new Set([
  ...Array.from(DEFAULT_RECIPE_IDS),
  ...Array.from(ICONIC_COCKTAIL_IDS),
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
  /** The category the maker chose when this drink was saved. */
  categoryId?: string;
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
    // A shared drink keeps its maker, so their profile opens from the drink page.
    ...(drink.by ? { by: drink.by } : {}),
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
// A new pour starts at a sensible size for its kind. The maker can change it after.
const DEFAULT_POUR_OZ: Record<string, number> = {
  liquors: 1.5,
  liqueurs: 0.5,
  wines: 2,
  juices: 2,
  mixers: 3,
  syrups: 0.5,
  other: 1,
};
const DEFAULT_PORTION: Record<string, number> = { bitters: 2, seasonings: 1, garnishes: 1 };
// The type names on the "Add any ingredient" picker stay distinct from the list headings.
const INGREDIENT_TYPE_LABEL: Record<string, string> = {
  liquors: "Liquor",
  liqueurs: "Liqueur",
  wines: "Wine or vermouth",
  bitters: "Bitter drops",
  ice: "Ice cubes",
  juices: "Juice",
  mixers: "Mixer",
  syrups: "Syrup or sweetener",
  other: "Other",
  seasonings: "Seasoning",
  garnishes: "Garnish",
};
// The true colour of an ingredient made by hand, by its kind.
const CUSTOM_INGREDIENT_COLOR: Record<string, string> = {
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
// Ounces can sit on a quarter, so 0.25 reads as 0.25, not 0.3.
const formatOz = (value: number) =>
  Number.isInteger(value) ? `${value}` : `${Math.round(value * 100) / 100}`;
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
// Ingredient names sit between the glass and the panel edge, so the column is
// narrow. These are the top and bottom rows, as a share of the glass height.
const LABEL_TOP = 8;
const LABEL_BOTTOM = 90;
// A narrow column and a large system font can make a three-word name need three
// lines. Shrink only that name, down to 70 per cent, until two lines fit.
function fitWingName(name: HTMLElement) {
  name.style.fontSize = "";
  const fits = () => name.scrollHeight <= name.clientHeight + 1;
  if (fits()) return;
  const base = parseFloat(getComputedStyle(name).fontSize) || 12;
  for (let step = 1; step <= 6; step += 1) {
    name.style.fontSize = `${base * (1 - step * 0.05)}px`;
    if (fits()) return;
  }
}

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
  saveCategories,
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
  // The shelves a saved drink can join: the reader's own, then the built-in ones.
  saveCategories: Array<{ id: string; label: string; custom?: boolean }>;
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
  type IngredientLike = { id: string; label: string; color: string; category: string };
  type Pour = IngredientLike & { amount?: number };
  // What Empty glass removed, kept so Undo can put the same drink back.
  type ResetSnapshot = {
    pours: Pour[];
    character: { healthy: boolean; sweet: boolean; boozy: boolean };
    drinkName: string;
    drinkDescription: string;
    drinkRequest: string;
    chosenGlass: string | null;
    aiPoured: boolean;
    assistantAnswer: MixologyAnswer | null;
    assistantHistory: AssistantHistoryTurn[];
    assistantOffline: boolean;
  };
  const [pours, setPours] = useState<Pour[]>([]);
  // The space between two labels on one side, as a share of the glass height.
  // It follows the real label height, so a larger Android font size still fits.
  const [wingGap, setWingGap] = useState(20);
  const wingsRef = useRef<HTMLDivElement | null>(null);
  // The maker says what the drink is. The ingredients never set these marks.
  const [character, setCharacter] = useState({ healthy: false, sweet: false, boozy: false });
  const [drinkName, setDrinkName] = useState("");
  // What the reader typed about the ingredients they have, and the steps the
  // builder wrote from it. The steps are kept with the drink, one line each.
  const [drinkRequest, setDrinkRequest] = useState("");
  const [drinkDescription, setDrinkDescription] = useState("");
  const [ownName, setOwnName] = useState("");
  const [ownCategory, setOwnCategory] = useState("juices");
  // A pour, a name or a written request counts as a drink on the bench.
  const building = pours.length > 0 || drinkName.trim() !== "" || drinkRequest.trim() !== "";
  useEffect(() => {
    onBuildingChange?.(building);
    // Leaving the bench lets the start rule work again on the next visit.
    return () => onBuildingChange?.(false);
  }, [building, onBuildingChange]);
  // Measure the labels after they draw, then keep the gap a little larger than
  // the tallest one. A big system font or a new screen size changes the label
  // height, and the observer measures again.
  useEffect(() => {
    const wrap = wingsRef.current;
    if (!wrap) return;
    const measure = () => {
      const height = wrap.clientHeight;
      const nodes = Array.from(wrap.querySelectorAll<HTMLElement>(".custom-wing"));
      if (!height || nodes.length === 0) return;
      nodes.forEach((node) => {
        const name = node.querySelector<HTMLElement>(".custom-wing-name");
        if (name) fitWingName(name);
      });
      const tallest = Math.max(...nodes.map((node) => node.offsetHeight));
      const left = nodes.filter((node) => node.classList.contains("left")).length;
      const rows = Math.max(left, nodes.length - left);
      // No gap can make four rows fit in a short glass: use the room there is.
      const cap = rows > 1 ? (LABEL_BOTTOM - LABEL_TOP) / (rows - 1) : 40;
      const needed = Math.ceil(((tallest + 4) / height) * 100);
      setWingGap((current) => {
        const next = Math.min(Math.max(20, needed), cap);
        return Math.abs(current - next) >= 1 ? next : current;
      });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    // Only the frame is watched: a shrunken name must not start a new measure.
    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [pours]);
  // A new pour starts at a standard size for its kind.
  const defaultAmountFor = (category: string) => {
    if (POURED_CATEGORIES.has(category)) return DEFAULT_POUR_OZ[category] ?? 1;
    if (category === "ice") return HALF_CUP;
    return DEFAULT_PORTION[category] ?? 1;
  };
  const stepFor = (category: string) =>
    category === "ice" ? 0.5 : POURED_CATEGORIES.has(category) ? 0.25 : 1;
  // A liquid can go as low as a twentieth of an ounce, so a small glass with
  // many ingredients still fits every pour on the line.
  const minFor = (category: string) =>
    category === "ice" ? 0.5 : POURED_CATEGORIES.has(category) ? 0.05 : 1;
  // The word beside a pour's amount, e.g. oz, dashes, cups.
  const unitForPour = (pour: Pour) => {
    if (POURED_CATEGORIES.has(pour.category)) return "oz";
    const unit = UNIT_OF_CATEGORY[pour.category] ?? "piece";
    const count = Math.round(pour.amount ?? 1);
    return UNIT_WORDS[unit][count === 1 ? 0 : 1];
  };
  // What one pour adds, read the way the list beside the glass shows it.
  const pourAmountLabel = (pour: Pour) => {
    const amount = pour.amount ?? 0.5;
    if (POURED_CATEGORIES.has(pour.category)) {
      return `${formatOz(amount)} oz`;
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
    if (POURED_CATEGORIES.has(category)) return formatOz(total);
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
  // The playground opens with the Ingredients window shut and every category collapsed.
  const [uncontrolledIngredientsMenuOpen, setUncontrolledIngredientsMenuOpen] = useState(false);
  const ingredientsMenuOpen = controlledIngredientsMenuOpen ?? uncontrolledIngredientsMenuOpen;
  const setIngredientsMenuOpen = (next: boolean) => {
    if (controlledIngredientsMenuOpen === undefined) setUncontrolledIngredientsMenuOpen(next);
    onIngredientsMenuOpenChange?.(next);
  };
  const [openIngredientCategory, setOpenIngredientCategory] = useState<string | null>(null);
  // Alcohol starts shut like every other group. A search opens it when it finds a match.
  const [alcoholOpen, setAlcoholOpen] = useState(false);
  const closeIngredients = () => {
    setIngredientsMenuOpen(false);
    setOpenIngredientCategory(null);
    setAlcoholOpen(false);
  };
  // What the reader typed in the ingredient search, which looks across every group.
  const [ingredientSearch, setIngredientSearch] = useState("");
  const ingredientsListRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<HTMLElement | null>(null);
  const nameFieldRef = useRef<HTMLDivElement | null>(null);
  // A field half under the glass looks broken. Once the builder stops scrolling,
  // the name field snaps to whole or gone, never a cut half.
  useEffect(() => {
    const controls = controlsRef.current;
    const field = nameFieldRef.current;
    if (!controls || !field) return;
    let settleTimer: number | undefined;
    const settle = () => {
      const controlsRect = controls.getBoundingClientRect();
      const fieldRect = field.getBoundingClientRect();
      const visible =
        Math.min(fieldRect.bottom, controlsRect.bottom) - Math.max(fieldRect.top, controlsRect.top);
      if (visible <= 0 || visible >= fieldRect.height) return;
      const showWhole = visible >= fieldRect.height / 2;
      const target = showWhole
        ? 0
        : controls.scrollTop + fieldRect.bottom - controlsRect.top + 1;
      controls.scrollTo({ top: target, behavior: "smooth" });
    };
    const onScroll = () => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(settle, 140);
    };
    const kickoff = window.setTimeout(settle, 0);
    controls.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      controls.removeEventListener("scroll", onScroll);
      window.clearTimeout(settleTimer);
      window.clearTimeout(kickoff);
    };
  }, []);
  const [feedback, setFeedback] = useState("Choose ingredients to start your drink.");
  const [assistantAnswer, setAssistantAnswer] = useState<MixologyAnswer | null>(null);
  // True once the assistant fills the glass. The Empty glass button shows only then.
  const [aiPoured, setAiPoured] = useState(false);
  const [assistantBusy, setAssistantBusy] = useState(false);
  // A failed Advanced call marks the reply as offline, so the badge turns gray.
  const [assistantOffline, setAssistantOffline] = useState(false);
  const [assistantHistory, setAssistantHistory] = useState<AssistantHistoryTurn[]>([]);
  // The drink last saved from the AI reply card. The button reads "Saved" until
  // the drink changes, so one drink never makes two copies by mistake.
  const [savedAiKey, setSavedAiKey] = useState<string | null>(null);
  const [savedAiCategory, setSavedAiCategory] = useState("");
  const assistantAbortRef = useRef<AbortController | null>(null);
  // Empty glass keeps what it cleared for a short time, so the tap can be undone.
  const [lastReset, setLastReset] = useState<ResetSnapshot | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const dismissUndo = () => {
    if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
    undoTimerRef.current = null;
    setLastReset(null);
  };
  const offerUndo = (snapshot: ResetSnapshot) => {
    if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
    setLastReset(snapshot);
    // A short offer: after a few seconds the clean screen stands on its own.
    undoTimerRef.current = window.setTimeout(() => {
      undoTimerRef.current = null;
      setLastReset(null);
    }, 8000);
  };
  useEffect(() => () => {
    if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
  }, []);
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
  const totalOzLabel = formatOz(totalOz);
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

  // The drink sits between the glass's rim and its floor, with a small gap at the
  // top so the rim still shows. The layers and the wings both use that space.
  const glassSpan = glassShape.floor - glassShape.rim;
  // A V-shaped bowl holds much more near its rim, so its liquid height follows the
  // cube root of the volume. The other glasses fill in even bands. A drink that is
  // already over the glass keeps the old even bands, so it still reads as too full.
  const layerPours = pours.filter(
    (pour) => pour.category !== "garnishes" && pour.category !== "bitters" && pour.category !== "seasonings",
  );
  const layerTotal = layerPours.reduce((sum, pour) => sum + (pour.amount ?? 0.5), 0);
  const coneBowl =
    (glassShape.id === "cocktail" || glassShape.id === "martini") &&
    layerTotal <= capacityOz + 0.001;
  // A V bowl has no room to spare at the wide top, so a full drink reaches the rim.
  // The other glasses keep a small gap so the rim still shows.
  const headroom = coneBowl ? 0 : 2.5;
  const drinkSpan = glassSpan - headroom;
  // How far up the glass a volume of liquid reaches: 0 at the floor, 1 at the rim.
  const fillLevel = (oz: number) => {
    const fraction = capacityOz > 0 ? Math.min(1, Math.max(0, oz / capacityOz)) : 0;
    return coneBowl ? Math.cbrt(fraction) : fraction;
  };
  // The colour bands, stacked from the glass's floor up to its rim.
  let layerBase = 0;
  const layers = layerPours.map((pour, index) => {
    const amount = pour.amount ?? 0.5;
    if (coneBowl) {
      const top = fillLevel(layerBase + amount);
      const height = Math.max(0, (top - fillLevel(layerBase)) * drinkSpan);
      const y = glassShape.floor - top * drinkSpan;
      layerBase += amount;
      return { key: `${pour.id}-${index}`, color: pour.color, y, height };
    }
    const height = Math.min(drinkSpan, (amount / capacityOz) * drinkSpan);
    const y = glassShape.floor - Math.min(drinkSpan, ((layerBase + amount) / capacityOz) * drinkSpan);
    layerBase += amount;
    return { key: `${pour.id}-${index}`, color: pour.color, y, height };
  });

  let wingBase = 0;
  const wings = wingPours.map((pour, index) => {
    const amount = pour.amount ?? 0.5;
    // The leader ends in the middle of the band it names.
    const band = layers[index];
    const attach = Math.max(
      glassShape.rim + headroom,
      Math.min(glassShape.floor, band ? band.y + band.height / 2 : glassShape.floor),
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
  // Keep every name and amount close to its own colour band. The pours alternate
  // sides, so the two lists stagger with the bands. If two rows on one side would
  // touch, push them apart by the smallest amount that keeps them readable.
  // A two-line name and its amount take about 18 per cent of the glass height,
  // so 20 per cent leaves a visible gap between two labels. `wingGap` grows
  // with the measured label height when the system font is larger.
  for (const side of ["left", "right"] as const) {
    const group = wings.filter((wing) => wing.side === side).sort((a, b) => a.attach - b.attach);
    if (!group.length) continue;
    const rows = group.map((wing) => Math.max(LABEL_TOP, Math.min(LABEL_BOTTOM, wing.attach)));
    for (let index = 1; index < rows.length; index += 1) {
      rows[index] = Math.max(rows[index]!, rows[index - 1]! + wingGap);
    }
    const overflow = rows[rows.length - 1]! - LABEL_BOTTOM;
    if (overflow > 0) {
      for (let index = 0; index < rows.length; index += 1) rows[index]! -= overflow;
      for (let index = rows.length - 2; index >= 0; index -= 1) {
        rows[index] = Math.min(rows[index]!, rows[index + 1]! - wingGap);
      }
    }
    const under = LABEL_TOP - rows[0]!;
    if (under > 0) {
      for (let index = 0; index < rows.length; index += 1) rows[index]! += under;
      for (let index = 1; index < rows.length; index += 1) {
        rows[index] = Math.max(rows[index]!, rows[index - 1]! + wingGap);
      }
    }
    group.forEach((wing, index) => {
      wing.labelY = Math.max(LABEL_TOP, Math.min(LABEL_BOTTOM, rows[index]!));
    });
  }
  // A thin light edge on the top pour reads as the surface of the liquid.
  const topLayer = layers[layers.length - 1];
  const surfaceEdge = topLayer ? glassEdgeAt(glassShape, topLayer.y) : null;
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
      amount: pour.amount ?? defaultAmountFor(pour.category),
      unit: POURED_CATEGORIES.has(pour.category) ? "oz" : (UNIT_OF_CATEGORY[pour.category] ?? "piece"),
    })),
    totalOz,
    glass: servedGlass,
    method: mixMethod,
    character,
  });

  // The AI card's save button belongs to the drink it shows. A new answer, a tweak
  // or a changed pour makes a new key, so it can be saved as its own drink.
  const aiSaveKey =
    assistantAnswer?.kind === "drink"
      ? JSON.stringify({
          name: drinkName,
          glass: servedGlass,
          method: mixMethod,
          pours: pours.map((pour) => [pour.id, pour.amount ?? 0]),
        })
      : null;
  const aiDrinkSaved = aiSaveKey !== null && savedAiKey === aiSaveKey;
  const saveAiDrinkToCategory = (categoryId: string) => {
    const chosen = saveCategories.find((category) => category.id === categoryId);
    if (!isSubscriber) {
      onRequestSubscription();
      return;
    }
    if (!aiSaveKey || !canServe || aiDrinkSaved || !chosen) return;
    onSavePersonal({ ...makeSavedDrink(), categoryId: chosen.id });
    setSavedAiKey(aiSaveKey);
    setSavedAiCategory(chosen.label);
    setFeedback(`${drinkName.trim() || "Your drink"} saved to ${chosen.label}.`);
  };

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
    // The glass now holds the assistant's drink, so Empty glass can clear it.
    setAiPoured(true);
    if (nextCharacter) setCharacter({ ...nextCharacter });
    setMixing(null);
    setMixed(false);
    setServed(false);
    setSaveDestination(null);
    setSaveDialogOpen(false);
    setFeedback(`${plan.totalOz} oz in a ${plan.glass.toLowerCase()}. Mix and serve when it looks right.`);
  };

  // The assistant always fills the glass it names, so the plan is scaled to that glass
  // before it is shown or poured. The ratio between pours stays the same.
  const fillPlanToGlass = (answer: MixologyAnswer): MixologyAnswer => {
    if (answer.kind !== "drink") return answer;
    const capacity = glassById(glassStyleFor(answer.plan.glass)).oz;
    // Ice in a stirred drink takes room in the glass, so the liquids get the rest.
    const iceOz =
      answer.plan.method === "stir"
        ? answer.plan.pours
            .filter((pour) => pour.category === "ice")
            .reduce((sum, pour) => sum + pour.amount * OUNCES_PER_CUP, 0)
        : 0;
    const pours = scalePoursToTarget(answer.plan.pours, Math.max(0, capacity - iceOz));
    const totalOz =
      Math.round(
        pours.reduce((sum, pour) => {
          if (POURED_CATEGORIES.has(pour.category)) return sum + pour.amount;
          if (pour.category === "ice" && answer.plan.method === "stir") {
            return sum + pour.amount * OUNCES_PER_CUP;
          }
          return sum;
        }, 0) * 100,
      ) / 100;
    return { ...answer, plan: { ...answer.plan, pours, totalOz } };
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
      const hasContext = assistantHistory.length > 0 || Boolean(activeSnapshot);
      const reply = await requestAdvancedAnswer(
        hasContext
          ? {
              message,
              history: assistantHistory,
              currentDrink: activeSnapshot,
            }
          : message,
        controller.signal,
      );
      const answer = fillPlanToGlass(reply);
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
        // The answer fills the glass at once, so it takes no second tap.
        pourPlannedDrink(answer.plan, answer.character);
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
    // A new ask replaces the clean screen, so the undo offer goes.
    dismissUndo();
    void askOnlineAssistant(text);
  };

  // A glass switch keeps the recipe's ratios and fits the new glass size.
  const switchGlass = (next: (typeof GLASSES)[number]) => {
    if (mixing) return;
    setChosenGlass(next.label);
    if (pours.length > 0) {
      const scaled = scalePoursToTarget(pours as never, next.oz) as Pour[];
      setPours(scaled);
      // The card follows the glass in front of you: same glass and same amounts.
      setAssistantAnswer((current) => {
        if (current?.kind !== "drink") return current;
        const total = Math.round(
          scaled.reduce((sum, pour) => {
            if (POURED_CATEGORIES.has(pour.category)) return sum + (pour.amount ?? 0.5);
            if (pour.category === "ice" && current.plan.method === "stir") {
              return sum + (pour.amount ?? HALF_CUP) * OUNCES_PER_CUP;
            }
            return sum;
          }, 0) * 100,
        ) / 100;
        return {
          ...current,
          plan: {
            ...current.plan,
            glass: next.label,
            totalOz: total,
            pours: scaled.map((pour) => ({
              id: pour.id,
              label: pour.label,
              color: pour.color,
              category: pour.category,
              amount: pour.amount ?? 0.5,
              known: true,
            })),
          },
        };
      });
      setFeedback(`Scaled the drink for a ${next.short.toLowerCase()}. It holds ${next.oz} oz.`);
    } else {
      setFeedback(`Serving in a ${next.short.toLowerCase()}. It holds ${next.oz} oz.`);
    }
    setMixed(false);
    setServed(false);
  };

  // One tap moves left or right to the next glass.
  const cycleGlass = (step: 1 | -1 = 1) => {
    if (mixing) return;
    const at = GLASSES.findIndex((glass) => glass.id === glassShape.id);
    const next = GLASSES[(at + step + GLASSES.length) % GLASSES.length]!;
    switchGlass(next);
  };

  const chooseGlass = (label: string) => {
    const next = GLASSES.find((glass) => glass.label === label);
    if (next) switchGlass(next);
  };

  const addIngredient = (ingredient: IngredientLike, amount?: number) => {
    if (pours.length >= 32 || mixing) return;
    // A new pour starts a new drink, so the undo offer goes.
    dismissUndo();
    setPours((current) => [
      ...current,
      { ...ingredient, amount: amount ?? defaultAmountFor(ingredient.category) },
    ]);
    setMixed(false);
    setServed(false);
    setSaveDestination(null);
    setSaveDialogOpen(false);
    setFeedback("Added. Set its amount in your mix, then shake or stir.");
  };

  // Any ingredient the bar list does not hold can still go in the glass.
  const addOwnIngredient = () => {
    const label = ownName.trim().replace(/\s+/g, " ").slice(0, 40);
    if (!label) return;
    if (ALCOHOL_GROUPS.has(ownCategory) && !isSubscriber) {
      onRequestSubscription();
      return;
    }
    const slug = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 24);
    addIngredient(
      {
        id: `custom-${slug || "pour"}-${Date.now().toString(36)}`,
        label: label.charAt(0).toUpperCase() + label.slice(1),
        color: CUSTOM_INGREDIENT_COLOR[ownCategory] ?? "#E8916F",
        category: ownCategory,
      },
      defaultAmountFor(ownCategory),
    );
    setOwnName("");
  };

  // Change one pour in the glass. Liquids move in quarter ounces, but a fifth of a
  // tenth is kept when a glass scale makes a smaller amount. Cups in halves, and a
  // dash, pinch or garnish in whole steps.
  const updatePourAmount = (index: number, next: number) => {
    setPours((current) =>
      current.map((pour, at) => {
        if (at !== index) return pour;
        const step = stepFor(pour.category);
        const min = minFor(pour.category);
        const max = POURED_CATEGORIES.has(pour.category) ? 196 : 40;
        const unit = POURED_CATEGORIES.has(pour.category) ? 0.05 : step;
        const rounded = Math.round(next / unit) * unit;
        const amount = Math.min(max, Math.max(min, Number.isFinite(rounded) ? rounded : min));
        return { ...pour, amount: Math.round(amount * 100) / 100 };
      }),
    );
    setMixed(false);
    setServed(false);
    setSaveDestination(null);
    setSaveDialogOpen(false);
  };

  const removePour = (index: number) => {
    setPours((current) => current.filter((_, at) => at !== index));
    setMixed(false);
    setServed(false);
    setSaveDestination(null);
    setSaveDialogOpen(false);
  };

  const emptyGlass = () => {
    setPours([]);
    setAiPoured(false);
    setMixed(false);
    setServed(false);
    setSaveDestination(null);
    setSaveDialogOpen(false);
    setFeedback("The glass is empty. Add any ingredient to start again.");
  };

  // Empty glass starts again: the glass, the request, the answer and the chat history all go.
  const emptyAssistantGlass = () => {
    offerUndo({
      pours: pours.map((pour) => ({ ...pour })),
      character: { ...character },
      drinkName,
      drinkDescription,
      drinkRequest,
      chosenGlass,
      aiPoured,
      assistantAnswer,
      assistantHistory,
      assistantOffline,
    });
    // A request still on its way must not fill the glass again after the reset.
    assistantAbortRef.current?.abort();
    assistantAbortRef.current = null;
    setAssistantBusy(false);
    emptyGlass();
    setChosenGlass(null);
    setDrinkName("");
    setDrinkDescription("");
    setDrinkRequest("");
    setAssistantAnswer(null);
    setAssistantHistory([]);
    setAssistantOffline(false);
    setCharacter({ healthy: false, sweet: false, boozy: false });
    setFeedback("Clean start. Ask for a drink or add an ingredient.");
  };

  // Puts back the drink and the request the last Empty glass removed.
  const undoLastReset = () => {
    if (!lastReset) return;
    const snapshot = lastReset;
    dismissUndo();
    setPours(snapshot.pours);
    setCharacter({ ...snapshot.character });
    setDrinkName(snapshot.drinkName);
    setDrinkDescription(snapshot.drinkDescription);
    setDrinkRequest(snapshot.drinkRequest);
    setChosenGlass(snapshot.chosenGlass);
    setAiPoured(snapshot.aiPoured);
    setAssistantAnswer(snapshot.assistantAnswer);
    setAssistantHistory(snapshot.assistantHistory);
    setAssistantOffline(snapshot.assistantOffline);
    setMixing(null);
    setMixed(false);
    setServed(false);
    setSaveDestination(null);
    setSaveDialogOpen(false);
    setFeedback(
      snapshot.pours.length
        ? `${snapshot.drinkName.trim() || "Your drink"} is back in the glass.`
        : "Your request is back.",
    );
  };

  // Groups that Pour Plus holds, so a search result from them asks for it too.
  const paidGroups = new Set(
    CUSTOM_INGREDIENT_GROUPS.filter((group) => "paid" in group && group.paid).map((group) => group.id),
  );
  // One ingredient button, used by the groups and by the search results alike.
  const ingredientButton = (ingredient: IngredientLike, paid: boolean) => {
    const inGlass = pouredOf(ingredient.id);
    const shown = pouredLabel(ingredient.category, inGlass);
    return (
      <button
        key={ingredient.id}
        type="button"
        className="custom-splash"
        data-ingredient={ingredient.id}
        aria-label={`Add ${ingredient.label}`}
        disabled={pours.length >= 32 || Boolean(mixing)}
        onClick={() => {
          if (paid && !isSubscriber) {
            onRequestSubscription();
            return;
          }
          addIngredient(
            ingredient,
            defaultAmountFor(ingredient.category),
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
            <div
              className="custom-glass-frame"
              style={{ "--glass-aspect": glassShape.aspect } as CSSProperties}
            >
            <div
              className="custom-glass-wrap"
              data-glass={glassShape.id}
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
                    {topLayer && surfaceEdge ? (
                      <ellipse
                        cx={(surfaceEdge.left + surfaceEdge.right) / 2}
                        cy={topLayer.y.toFixed(3)}
                        rx={(surfaceEdge.right - surfaceEdge.left) / 2}
                        ry="0.65"
                        fill="#FFFFFF"
                        opacity="0.22"
                      />
                    ) : null}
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
                <div className="custom-wings" ref={wingsRef}>
                  {/* A thin line in the pour's colour ties each name to its own band. */}
                  <svg
                    className="custom-wing-lines"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    {wings.map((wing) => {
                      const edge = glassEdgeAt(glassShape, wing.attach);
                      const startX = wing.side === "right" ? 102 : -2;
                      return (
                        <line
                          key={`leader-${wing.key}`}
                          x1={startX}
                          y1={wing.labelY}
                          x2={wing.side === "right" ? edge.right : edge.left}
                          y2={wing.attach}
                          stroke={wing.color}
                          strokeWidth="1.2"
                          strokeLinecap="round"
                          opacity="0.8"
                          vectorEffect="non-scaling-stroke"
                        />
                      );
                    })}
                  </svg>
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
          <section className="custom-controls" aria-label="Custom drink controls" ref={controlsRef}>
            <div className="custom-name-field" ref={nameFieldRef}>
              <label className="custom-name-label" htmlFor="custom-drink-name">Name your drink</label>
              <input
                id="custom-drink-name"
                className="custom-name"
                value={drinkName}
                maxLength={48}
                placeholder="Your Custom Mix"
                onChange={(event) => setDrinkName(event.target.value)}
              />
            </div>
            <DrinkRequest
              value={drinkRequest}
              answer={assistantAnswer}
              isSubscriber={isSubscriber}
              onRequestSubscription={onRequestSubscription}
              busy={assistantBusy}
              advancedOffline={assistantOffline}
              onChange={(value) => {
                setDrinkRequest(value);
                setAssistantOffline(false);
              }}
              onAsk={askAssistant}
              showEmptyGlass={aiPoured}
              onEmpty={emptyAssistantGlass}
              showUndo={Boolean(lastReset)}
              onUndo={undoLastReset}
              canSave={aiPoured && pours.length > 0}
              savedCategory={aiDrinkSaved ? savedAiCategory : null}
              saveCategories={saveCategories}
              onSave={saveAiDrinkToCategory}
              onCancel={cancelAssistant}
            />
            <div className="custom-ingredients">
              <button
                type="button"
                className="custom-ingredients-open"
                aria-haspopup="dialog"
                aria-expanded={ingredientsMenuOpen}
                onClick={() => setIngredientsMenuOpen(true)}
              >
                <span>Mixology</span>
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
                  <div className="custom-ingredients-titles">
                    <h2 id="custom-ingredients-title">Mixology</h2>
                    <p className="custom-ingredients-sub">Any drink you can think of.</p>
                  </div>
                  <button type="button" className="custom-ingredients-close" aria-label="Close Mixology" onClick={closeIngredients}>
                    ×
                  </button>
                </header>
                {/* Every glass is one tap away. */}
                <div className="custom-glass-choice" role="group" aria-label="Choose a glass">
                  {GLASSES.map((glass) => (
                    <button
                      key={glass.id}
                      type="button"
                      className={glass.label === servedGlass ? "on" : undefined}
                      aria-pressed={glass.label === servedGlass}
                      onClick={() => chooseGlass(glass.label)}
                    >
                      {glass.short}
                    </button>
                  ))}
                </div>
                <section className="custom-mix" aria-label="Your mix">
                  <div className="custom-mix-head">
                    <h3 className="custom-solo-title">Your mix</h3>
                    <span className={overGlass ? "custom-mix-total over" : "custom-mix-total"}>
                      {totalOzLabel} / {capacityOz} oz
                    </span>
                    {pours.length ? (
                      <button type="button" className="custom-mix-empty" onClick={emptyGlass}>
                        Empty
                      </button>
                    ) : null}
                  </div>
                  {pours.length === 0 ? (
                    <p className="custom-mix-empty-note">Nothing here yet. Pick an ingredient below.</p>
                  ) : (
                    <ul className="custom-mix-list">
                      {pours.map((pour, index) => (
                        <li key={`${pour.id}-${index}`} className="custom-mix-row">
                          <i style={{ background: pour.color }} aria-hidden="true" />
                          <span className="custom-mix-name">{pour.label}</span>
                          <div className="custom-mix-stepper">
                            <button
                              type="button"
                              aria-label={`Less ${pour.label}`}
                              disabled={(pour.amount ?? 0) <= minFor(pour.category)}
                              onClick={() => updatePourAmount(index, (pour.amount ?? 0) - stepFor(pour.category))}
                            >
                              −
                            </button>
                            <input
                              type="number"
                              inputMode="decimal"
                              aria-label={`Amount of ${pour.label} in ${unitForPour(pour)}`}
                              step={stepFor(pour.category)}
                              min={minFor(pour.category)}
                              value={pour.amount ?? 0}
                              onChange={(event) => updatePourAmount(index, Number(event.target.value))}
                            />
                            <span>{unitForPour(pour)}</span>
                            <button
                              type="button"
                              aria-label={`More ${pour.label}`}
                              onClick={() => updatePourAmount(index, (pour.amount ?? 0) + stepFor(pour.category))}
                            >
                              +
                            </button>
                          </div>
                          <button
                            type="button"
                            className="custom-mix-remove"
                            aria-label={`Remove ${pour.label}`}
                            onClick={() => removePour(index)}
                          >
                            ×
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                {/* The search sits above the scrolling list, so nothing can pass it. */}
                <div className="custom-ingredient-search-row">
                  <Search size={16} aria-hidden="true" />
                  <input
                    type="search"
                    className="custom-ingredient-search"
                    aria-label="Search ingredients"
                    placeholder="Search ingredients"
                    value={ingredientSearch}
                    onChange={(event) => setIngredientSearch(event.target.value)}
                  />
                </div>
                <details className="custom-own">
                  <summary>
                    <Plus size={14} aria-hidden="true" />
                    <span>Add your own ingredient</span>
                  </summary>
                <form
                  className="custom-own-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    addOwnIngredient();
                  }}
                >
                  <input
                    type="text"
                    aria-label="Your own ingredient"
                    placeholder="Add any ingredient"
                    maxLength={40}
                    value={ownName}
                    onChange={(event) => setOwnName(event.target.value)}
                  />
                  <ThemeSelect
                    label="Ingredient type"
                    value={ownCategory}
                    groups={[
                      {
                        options: CUSTOM_INGREDIENT_GROUPS.map((group) => ({
                          value: group.id,
                          label: INGREDIENT_TYPE_LABEL[group.id] ?? group.label,
                        })),
                      },
                    ]}
                    onChange={setOwnCategory}
                  />
                  <button type="submit" disabled={!ownName.trim()}>
                    Add
                  </button>
                </form>
                </details>
                <div className="custom-splashes" role="group" aria-label="Ingredients" ref={ingredientsListRef}>
                  {ingredientQuery && ingredientResults.length === 0 ? (
                    <p className="custom-ingredient-note">
                      No ingredients match “{ingredientSearch.trim()}”. Add it with Add your own ingredient above.
                    </p>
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
                  </div>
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
                  setFeedback("Saved to My drinks.");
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
                  setFeedback("Posted to Community. Your drinks are on both phones.");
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

type PayMode = "sub";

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

/** A coin for the points wallet, the market price and the purchase receipt. */
function CoinIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 7.4v9.2" />
      <path d="M14.8 9.5c-.6-.8-1.7-1.2-2.9-1.2-1.6 0-2.8.8-2.8 2 0 2.7 5.8 1.2 5.8 3.9 0 1.2-1.3 2.1-3 2.1-1.3 0-2.4-.5-3-1.4" />
    </svg>
  );
}

function CheckIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12.5 4.4 4.4L19 7.3" />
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
  glass,
  actionAnimation,
  onActionAnimationEnd,
}: {
  recipe: Recipe;
  added: number[];
  round: number;
  status: string;
  /** The drink's name, shown beside the glass when it is open. */
  title?: string;
  /** The glass the drink is served in, when it is not the recipe's own. */
  glass?: string;
  actionAnimation: "shake" | "stir" | null;
  onActionAnimationEnd: () => void;
}) {
  let filled = 0;
  let fizzy = false;
  for (const k of added) {
    filled += fillPercent(recipe, k);
    if (CARBONATED.has(recipe.ing[k]?.n ?? "")) fizzy = true;
  }
  // The recipe's own glass picks the shape and the bowl the drink fills, unless
  // the drink page has put the drink in another glass.
  const glassShape = glassForStyle(glass ?? recipe.glass);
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

/** The glasses a drink page can serve in: every shape except the party jug. */
const SERVING_GLASSES = GLASSES.filter((glass) => glass.id !== "dispenser");

function Maker({
  recipe,
  oz,
  onToggleOz,
  onRemove,
  liked = false,
  onToggleLike,
  onOpenCreator,
}: {
  recipe: Recipe;
  oz: boolean;
  onToggleOz: () => void;
  // A saved drink can leave the book from this page.
  onRemove?: (() => void) | undefined;
  // A shared drink can be hearted, and its maker has a profile to open.
  liked?: boolean;
  onToggleLike?: () => void;
  onOpenCreator?: (handle: string) => void;
}) {
  // A community drink is a finished recipe: the glass is full and nothing is added.
  const isCommunity = recipe.cat === "comm";
  // The drink opens in its own glass, and the picker can put it in any other.
  const baseShape = glassForStyle(recipe.glass);
  const baseGlass = baseShape.label;
  const [glassLabel, setGlassLabel] = useState(baseGlass);
  // A drink that starts in the jug keeps it in the list, so the arrows can come back.
  const glassChoices = baseShape.id === "dispenser" ? [baseShape, ...SERVING_GLASSES] : SERVING_GLASSES;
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
  // The steps and the drawing follow the glass on the page.
  const stepsHere = stepsInGlass(recipe.steps, baseGlass, glassLabel);
  const glassShape = glassForStyle(glassLabel);
  const glassAt = glassChoices.findIndex((glass) => glass.id === glassShape.id);
  const moveGlass = (step: 1 | -1) => {
    const next = glassChoices[(glassAt + step + glassChoices.length) % glassChoices.length]!;
    setGlassLabel(next.label);
  };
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

  // A handle that starts with @ belongs to a person, so it opens their profile.
  const makerHandle = recipe.by?.startsWith("@") && onOpenCreator ? recipe.by : null;

  return (
    <>
      <Stage
        recipe={recipe}
        added={added}
        round={round}
        title={recipe.name}
        glass={glassLabel}
        status={statusText(
          recipe,
          isCommunity ? recipe.ing.length : added.length,
          isCommunity ? recipe.steps.length : steps.length,
        )}
        actionAnimation={actionQueue[0]?.type ?? null}
        onActionAnimationEnd={finishActionAnimation}
      />
      <div className="panel">
        <p className="meta">
          {glassLabel}
          {recipe.by ? (
            <>
              {" · Shared by "}
              {makerHandle ? (
                <button
                  type="button"
                  className="creator-link"
                  onClick={() => onOpenCreator?.(makerHandle)}
                  title={`Open ${makerHandle}'s profile`}
                >
                  {makerHandle}
                </button>
              ) : (
                recipe.by
              )}
            </>
          ) : recipe.tag ? (
            ` · ${recipe.tag}`
          ) : (
            ` · ${drinkKind(recipe)}`
          )}
        </p>
        <div className="row">
          {/* The glass is the serving choice: the shape, the steps and the drawing follow it. */}
          <div className="stepper glass-stepper" role="group" aria-label="Serving glass">
            <button
              type="button"
              aria-label="Previous serving glass"
              onClick={() => moveGlass(-1)}
            >
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>
            <span aria-live="polite">{glassLabel}</span>
            <button
              type="button"
              aria-label="Next serving glass"
              onClick={() => moveGlass(1)}
            >
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
          <button type="button" className="chip" aria-pressed={!oz} onClick={onToggleOz}>
            {oz ? "Show in mL" : "Show in oz"}
          </button>
          {isCommunity && onToggleLike ? (
            <button
              type="button"
              className={liked ? "detail-like liked" : "detail-like"}
              aria-pressed={liked}
              aria-label={liked ? `Unlike ${recipe.name}` : `Like ${recipe.name}`}
              title={liked ? "You like this" : "Like this drink"}
              onClick={onToggleLike}
            >
              <HeartIcon filled={liked} />
            </button>
          ) : null}
        </div>
        <h3>Steps</h3>
        <ul>
          {stepsHere.map((step, k) => {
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
              stepsHere.flatMap((step) => {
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
                <span className="qty">{formatQty(ingredient, 1, oz)}</span>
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
        {onRemove ? (
          <button
            type="button"
            className="made-remove"
            aria-label={`Remove ${recipe.name} from your drinks`}
            onClick={onRemove}
          >
            <TrashIcon />
            Remove from your drinks
          </button>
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
  // A drink marked free opens at once instead of asking for the subscription.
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
            <h3>Unlock this recipe</h3>
            <button type="button" className="buy" onClick={() => onPay("sub")}>
              Subscribe: {SUBSCRIPTION_PRICE} a month
            </button>
            <p className="opt">All recipes, Community, live races, the full bar and Seasonal drinks. Cancel any time.</p>
            <p className="opt">{SUBSCRIPTION_REASON}</p>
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

type CommunityTab =
  | "recipes"
  | "bartender"
  | "wardrobe"
  | "flair"
  | "glass-skins"
  | "profile-icons"
  | "profile-themes"
  | "friends";
type CommunitySection = "recipes" | "bartender" | "shop" | "friends";
const BARTENDER_COMMUNITY_TABS: readonly CommunityTab[] = ["bartender", "wardrobe", "flair"];
const SHOP_COMMUNITY_TABS: readonly CommunityTab[] = ["glass-skins", "profile-icons", "profile-themes"];

function communitySectionFor(tab: CommunityTab): CommunitySection {
  if (tab === "recipes") return "recipes";
  if (tab === "friends") return "friends";
  if (BARTENDER_COMMUNITY_TABS.includes(tab)) return "bartender";
  return "shop";
}

export function PourApp({
  drinkId,
  filter,
  onPick,
  onHome,
  onFilter,
  onRecipes,
  initialGame,
}: {
  drinkId: string;
  filter: string;
  onPick: (id: string) => void;
  onHome: () => void;
  onFilter: (filter: string) => void;
  // One replace to the Recipes book's own address: no drink, the all filter.
  onRecipes?: () => void;
  // Where a fresh start opens: the Pour Together game selection, or Speed Pour over it.
  initialGame?: "together" | "speed-pour" | "competitive" | null | undefined;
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
  const [togetherOpen, setTogetherOpen] = useState(initialGame === "together" || initialGame === "speed-pour" || initialGame === "competitive");
  // Speed Pour runs inside the main app, over the game selection menu.
  const [speedPourOpen, setSpeedPourOpen] = useState(initialGame === "speed-pour");
  // A drink opened from Community goes back there, not to the recipe book.
  const [openedFromCommunity, setOpenedFromCommunity] = useState(() => startsOnDrink && filter === "comm");
  // A drink opened from the recipe book goes back to the book.
  const [openedFromBook, setOpenedFromBook] = useState(() => startsOnDrink && filter !== "comm");
  // A drink opened from the book's own drink list goes back to the menu, not a category.
  const [openedFromBookMenu, setOpenedFromBookMenu] = useState(false);
  // The profile sits on the Community screen, to the right of its heading.
  const [profileOpen, setProfileOpen] = useState(false);
  // The community market: the recipe being bought, and the fun receipt after.
  const [marketTargetId, setMarketTargetId] = useState<string | null>(null);
  // The Community shop: the item in the buy card, and whether the card is buying or done.
  const [shopTargetId, setShopTargetId] = useState<string | null>(null);
  const [shopStage, setShopStage] = useState<"confirm" | "buying" | "done">("confirm");
  const [shopError, setShopError] = useState<string | null>(null);
  const [marketStage, setMarketStage] = useState<"confirm" | "buying" | "done">("confirm");
  const [marketError, setMarketError] = useState<string | null>(null);
  const [marketReceipt, setMarketReceipt] = useState<{ creator: string; points: number } | null>(null);
  // Pour points. A guest keeps a wallet in this browser; a signed-in person's
  // wallet lives on the server, so recipe sales reach the maker's wallet.
  const [wallet, setWallet] = useState<WalletInfo>(() => loadGuestWallet());
  // A shared drink's maker has a small public profile of their own.
  const [creatorHandle, setCreatorHandle] = useState<string | null>(null);
  // The public profile read from the server for the maker card, when there is one.
  const [creatorProfile, setCreatorProfile] = useState<CloudPublicProfile | null>(null);
  const creatorDialogRef = useRef<HTMLDivElement>(null);
  const creatorCloseButton = useRef<HTMLButtonElement>(null);
  // The handle that opened the card, so focus can go back to it on close.
  const creatorReturnFocus = useRef<HTMLElement | null>(null);
  // A signed-in person's name comes from their account, so the profile never calls
  // them a guest after they sign up.
  const [profileName] = useState(() => {
    const user = cloudUser();
    return user?.name?.trim() || user?.handle || "Guest";
  });
  // The profile picture is kept in this browser; Speed Pour reads the same saved pick.
  const [profilePic, setProfilePic] = useState<ProfileIconId>(() => loadProfileIcon());
  // The custom bartender is the main profile picture now. The draft holds edits until the user taps Save.
  const [bartenderLook, setBartenderLook] = useState<BartenderLook>(() => loadBartenderLook());
  const [bartenderDraft, setBartenderDraft] = useState<BartenderLook | null>(null);
  const [bartenderJustSaved, setBartenderJustSaved] = useState(false);
  // The rest of the look: a shop theme, a glass skin and a short bio.
  const [profileTheme, setProfileTheme] = useState<ProfileThemeId>(() => loadProfileTheme());
  const [glassSkin, setGlassSkin] = useState<GlassSkinId>(() => loadGlassSkin());
  const [profileBio, setProfileBio] = useState<string>(() => loadProfileBio());
  const profilePageRef = useRef<HTMLDivElement>(null);
  const [ingredientsMenuOpen, setIngredientsMenuOpen] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [communityMadeDrinks, setCommunityMadeDrinks] = useState<CommunityMadeDrink[]>([]);
  const [personalMadeDrinks, setPersonalMadeDrinks] = useState<CommunityMadeDrink[]>([]);
  // Drinks taken from other people's shared mixes, kept apart from your own saves.
  const [downloadedDrinks, setDownloadedDrinks] = useState<CommunityMadeDrink[]>([]);
  // Hearts are kept per drink id in this browser, and stand in for the community's
  // vote count until there is a server to hold it.
  const [likedDrinks, setLikedDrinks] = useState<string[]>([]);
  // A signed-in person keeps their bar on the server; a guest keeps it in this browser.
  const [cloudAccount] = useState(() => cloudUser());
  const [cloudDrinks, setCloudDrinks] = useState<CloudDrink[]>(() => cloudDrinksFromCache());
  // Hearts given to a shared drink, from this device.
  const likedBefore = useRef<string[] | null>(null);
  useEffect(() => {
    const before = likedBefore.current;
    likedBefore.current = likedDrinks;
    if (!cloudAccount || !before) return;
    for (const id of likedDrinks) {
      if (!id.startsWith("cloud-") || before.includes(id)) continue;
      void heartDrinkInCloud(id, true)
        .then((likes) => {
          setCloudDrinks((current) =>
            current.map((drink) => (drink.id === id ? { ...drink, likes } : drink)),
          );
        })
        .catch(() => {
          // The heart still shows here; the next visit tries again.
        });
    }
    for (const id of before) {
      if (!id.startsWith("cloud-") || likedDrinks.includes(id)) continue;
      void heartDrinkInCloud(id, false)
        .then((likes) => {
          setCloudDrinks((current) =>
            current.map((drink) => (drink.id === id ? { ...drink, likes } : drink)),
          );
        })
        .catch(() => {
          // The heart is off here; the next visit tries again.
        });
    }
  }, [likedDrinks, cloudAccount]);
  // Downloads of a shared drink, from this device.
  const downloadedBefore = useRef<string[] | null>(null);
  useEffect(() => {
    const before = downloadedBefore.current;
    const now = downloadedDrinks.map((drink) => drink.id);
    downloadedBefore.current = now;
    if (!cloudAccount || !before) return;
    for (const drink of downloadedDrinks) {
      if (!drink.id.startsWith("cloud-") || before.includes(drink.id)) continue;
      void recordDownloadInCloud(drink.id)
        .then((downloads) => {
          setCloudDrinks((current) =>
            current.map((entry) => (entry.id === drink.id ? { ...entry, downloads } : entry)),
          );
        })
        .catch(() => {
          // The download still shows here; the next visit tries again.
        });
    }
  }, [downloadedDrinks, cloudAccount]);
  // The board takes fresh shared drinks when the app comes back to the front.
  useEffect(() => {
    const onCommunity = (event: Event) => {
      const drinks = (event as CustomEvent<CloudDrink[]>).detail;
      if (Array.isArray(drinks)) setCloudDrinks(drinks);
    };
    window.addEventListener("pour:community", onCommunity);
    return () => window.removeEventListener("pour:community", onCommunity);
  }, []);
  // The board can be read two ways: the community's favourites, or what arrived last.
  const [newCategoryName, setNewCategoryName] = useState("");
  const [communitySort, setCommunitySort] = useState<"loved" | "rising" | "downloaded" | "recent">("loved");
  // The search above the board narrows it to a drink name or a person's handle.
  const [communitySearch, setCommunitySearch] = useState("");
  // How many of the ranked drinks the board holds. It starts at ten and grows by
  // twenty-five when “Show more” is tapped, so a hundred drinks cost nothing until asked for.
  const [communityShown, setCommunityShown] = useState(10);
  // The Community sections: recipes, Bartender studio, shop shelves, and friends.
  const [communityTab, setCommunityTab] = useState<CommunityTab>("recipes");
  const communitySection = communitySectionFor(communityTab);
  // People from Pour accounts, read from the server when Community opens.
  const [peopleUsers, setPeopleUsers] = useState<CloudPublicProfile[]>([]);
  const [peopleLoading, setPeopleLoading] = useState(false);
  const [peopleQuery, setPeopleQuery] = useState("");
  // Friends on the server for a signed-in person, or in this browser for a guest.
  const [friendsState, setFriendsState] = useState<CloudFriends>({ friends: [], incoming: [], outgoing: [] });
  const [guestFriends, setGuestFriends] = useState<string[]>(() => loadGuestFriends());
  const [friendBusy, setFriendBusy] = useState<string | null>(null);
  const [friendError, setFriendError] = useState<string | null>(null);
  const showMoreCommunityDrinks = () => setCommunityShown((count) => count + 25);
  // A new ranking starts again from the top ten, or the board would open scrolled away.
  const chooseCommunitySort = (sort: "loved" | "rising" | "downloaded" | "recent") => {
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
  // Only a drink you saved can be taken off the book from its own page.
  const selectedPersonalDrink = Boolean(
    selectedMadeDrink && personalMadeDrinks.some((drink) => drink.id === selectedMadeDrink.id),
  );
  const [access, setAccess] = useState<Access>({ unlocked: false, owned: [] });
  // Exactly one screen shows at a time, and the rail marks that one: the playground,
  // the Recipes book, Community, or a drink inside them.
  const showingCommunity = communityOpen && !togetherOpen && access.unlocked;
  const showingBook = !communityOpen && !togetherOpen && allDrinksOpen;
  const customOpen = showsPlayground(activeDrinkId) && !selectedMadeDrink && !communityOpen && !allDrinksOpen && !togetherOpen;
  // A drink is open: the rail's recipes icon leads back to the book you picked it from.
  // The game is a screen of its own, never a drink over the menu.
  const recipeOpen = !customOpen && !showingBook && !showingCommunity && !togetherOpen;
  const [sideOpen, setSideOpen] = useState(false);
  const [pinPickerOpen, setPinPickerOpen] = useState(false);
  // The search beside the picker's heading, which narrows the drinks it lists.
  const [pinSearch, setPinSearch] = useState("");
  const [min, setMin] = useState(true);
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

  type PourScreen = "book" | "community" | "playground" | "together" | "drink";
  type PourOverlay =
    | null
    | { kind: "maker"; handle: string }
    | { kind: "profile" }
    | { kind: "pay"; mode: PayMode }
    | { kind: "market"; drinkId: string }
    | { kind: "shop"; itemId: string }
    | { kind: "pinPicker" }
    | { kind: "unpinCustom"; drink: CommunityMadeDrink }
    | { kind: "unpinRecipe"; recipe: { id: string; name: string } }
    | { kind: "ingredientsMenu" }
    | { kind: "saveDialog" }
    | { kind: "speedPour" };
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

  const currentScreen: PourScreen = togetherOpen
    ? "together"
    : showingCommunity
    ? "community"
    : showingBook
      ? "book"
      : customOpen
        ? "playground"
        : "drink";
  const currentOverlay: PourOverlay = speedPourOpen
    ? { kind: "speedPour" }
    : creatorHandle
    ? { kind: "maker", handle: creatorHandle }
    : customDrinkToUnpin
      ? { kind: "unpinCustom", drink: customDrinkToUnpin }
    : recipeToUnpin
      ? { kind: "unpinRecipe", recipe: recipeToUnpin }
      : pinPickerOpen
        ? { kind: "pinPicker" }
        : pay
          ? { kind: "pay", mode: pay }
          : marketTargetId
            ? { kind: "market", drinkId: marketTargetId }
            : shopTargetId
              ? { kind: "shop", itemId: shopTargetId }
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
      const nextIndex =
        typeof cur["__TSR_index"] === "number" ? (cur["__TSR_index"] as number) + 1 : undefined;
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

  const closeCommunity = useCallback(() => {
    setCommunityOpen(false);
    setProfileOpen(false);
  }, []);

  const closeProfilePanel = useCallback(() => {
    setProfileOpen(false);
    popNavIfTop((top) => top.overlay?.kind === "profile");
  }, [popNavIfTop]);

  const openCreatorProfile = (handle: string) => {
    const active = document.activeElement;
    creatorReturnFocus.current = active instanceof HTMLElement ? active : null;
    setCreatorHandle(handle);
    pushNav({ overlay: { kind: "maker", handle } });
  };

  const closeCreatorProfile = useCallback(() => {
    setCreatorHandle(null);
    popNavIfTop((top) => top.overlay?.kind === "maker");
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

  const closeMarket = useCallback(() => {
    setMarketTargetId(null);
    setMarketStage("confirm");
    setMarketError(null);
    setMarketReceipt(null);
    popNavIfTop((top) => top.overlay?.kind === "market");
  }, [popNavIfTop]);

  const closeShopModal = useCallback(() => {
    setShopTargetId(null);
    setShopStage("confirm");
    setShopError(null);
    popNavIfTop((top) => top.overlay?.kind === "shop");
  }, [popNavIfTop]);

  // Quitting Speed Pour closes the game layer and lands back on the game
  // selection screen (Pour Together), never on the website's download page.
  const exitSpeedPour = () => {
    setSpeedPourOpen(false);
    if (!popNavIfTop((top) => top.overlay?.kind === "speedPour")) {
      // The boot entry has nothing under it: drop the overlay in place.
      if (navStackRef.current[navSeqRef.current]?.overlay?.kind === "speedPour") {
        replaceNav({ overlay: null });
      }
    }
  };

  const openSpeedPour = () => {
    cancelBookGather();
    setSideOpen(false);
    setListOpen(false);
    setPinPickerOpen(false);
    setProfileOpen(false);
    setSpeedPourOpen(true);
    pushNav({ overlay: { kind: "speedPour" } });
  };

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
      // A shop or maker card that sits above the profile is not an outside tap.
      if (target.closest(".modal")) return;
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
  }, [communityOpen, communitySort, communityShown, communityTab]);

  // The category honeycomb scrolls too, so it wears the same lens: its bubbles grow
  // as they cross the middle of the menu.
  useEffect(() => {
    if (!allDrinksOpen || bookListOpen || communityOpen) return;
    const box = bookMenuRef.current;
    if (!box) return;
    return attachDock(box, ".category-chip-wrap");
  }, [allDrinksOpen, bookListOpen, communityOpen]);

  // A category's drinks are a honeycomb as well, so they take the same lens:
  // each drink grows as it crosses the middle of the scrolling menu.
  useEffect(() => {
    if (!allDrinksOpen || !bookListOpen || communityOpen) return;
    const box = bookMenuRef.current;
    if (!box) return;
    return attachDock(box, ".all-drink-entry");
  }, [allDrinksOpen, bookListOpen, communityOpen, activeFilter, recipeSearch]);

  // The saved drinks on the profile are a honeycomb too, so they take the same
  // lens as the profile scrolls.
  useEffect(() => {
    if (!profileOpen) return;
    const box = profilePageRef.current;
    if (!box) return;
    return attachDock(box, ".profile-bought-entry");
  }, [profileOpen, downloadedDrinks, access.owned]);

  // Saved choices live in the browser, so read them once the page is running there.
  useEffect(() => {
    try {
      if (localStorage.getItem("pourMin") === "1") setMin(true);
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
      if (creatorHandle) {
        closeCreatorProfile();
        return;
      }
      if (marketTargetId) {
        closeMarket();
        return;
      }
      if (shopTargetId) {
        closeShopModal();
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
  }, [customDrinkToUnpin, recipeToUnpin, pinPickerOpen, creatorHandle, marketTargetId, shopTargetId, pay, profileOpen, closePinPickerPanel, closeCreatorProfile, closeMarket, closeShopModal, closePayModal, closeProfilePanel, popNavIfTop]);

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

  // The maker card takes focus, keeps Tab inside, and gives the handle its focus back.
  useEffect(() => {
    if (!creatorHandle) return;
    creatorCloseButton.current?.focus();
    const returnTo = creatorReturnFocus.current;
    return () => {
      if (returnTo?.isConnected) returnTo.focus();
    };
  }, [creatorHandle]);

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
    if (cloudAccount) {
      void shareDrinkToCloud(drink)
        .then((row) => {
          setCloudDrinks((current) => [row, ...current.filter((entry) => entry.id !== row.id)]);
        })
        .catch(() => {
          // If the server cannot take it now, the drink stays in this browser.
          setCommunityMadeDrinks((current) => {
            const next = [{ ...drink, by: drink.by ?? "You" }, ...current];
            try {
              localStorage.setItem("pourCommunityMade", JSON.stringify(next));
            } catch {
              // Keep it visible for this visit.
            }
            return next;
          });
        });
      return;
    }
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

  // Your own shared mixes, counted in the profile's served total.
  const mySharedDrinks = [
    ...communityMadeDrinks.filter((drink) => (drink.by ?? "You") === "You"),
    ...(cloudAccount
      ? cloudDrinks.filter((drink) => drink.by === `@${cloudAccount.handle}`)
      : []),
  ];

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
    // A drink saved to one of your own categories joins that category.
    if (!drink.categoryId) return;
    setCustomCategories((current) => {
      const target = current.find((category) => category.id === drink.categoryId);
      if (!target) return current;
      const bookId = `custom-${drink.id}`;
      if (target.members.includes(bookId)) return current;
      const next = current.map((category) =>
        category.id === drink.categoryId
          ? { ...category, members: [...category.members, bookId] }
          : category,
      );
      store("pourCategories", JSON.stringify(next));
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

  // The wallet follows the account: a signed-in person's wallet is on the
  // server, a guest's wallet is in this browser. Opening the profile refreshes
  // it, so recipe sales show up without a reload.
  const refreshWallet = useCallback(async () => {
    if (!cloudAccount) {
      setWallet(loadGuestWallet());
      return;
    }
    try {
      setWallet(await fetchWallet());
    } catch {
      // Keep the last known balance when the server cannot answer.
    }
  }, [cloudAccount]);

  useEffect(() => {
    if (!cloudAccount) return;
    void refreshWallet();
  }, [cloudAccount, refreshWallet]);

  useEffect(() => {
    if (!profileOpen) return;
    void refreshWallet();
  }, [profileOpen, refreshWallet]);

  // A signed-in person keeps their look on the server, so other people see it.
  const persistProfileLook = useCallback(
    (look: ProfileLook) => {
      if (!cloudAccount) return;
      void saveCloudProfile(look).catch(() => {
        // The local pick still holds for this visit.
      });
    },
    [cloudAccount],
  );

  const refreshFriends = useCallback(async () => {
    if (!cloudAccount) return;
    try {
      setFriendsState(await fetchFriends());
    } catch {
      // Keep the last known friend list when the server cannot answer.
    }
  }, [cloudAccount]);

  // Load the saved look once for a signed-in account.
  useEffect(() => {
    if (!cloudAccount) return;
    let alive = true;
    void fetchMyProfile()
      .then((profile) => {
        if (!alive || !profile) return;
        setProfilePic(profile.icon);
        saveProfileIcon(profile.icon);
        setBartenderLook(profile.bartender);
        setBartenderDraft(null);
        setBartenderJustSaved(false);
        saveBartenderLook(profile.bartender);
        setProfileTheme(profile.theme);
        saveProfileTheme(profile.theme);
        setGlassSkin(profile.glassSkin);
        saveGlassSkin(profile.glassSkin);
        setProfileBio(profile.bio);
        saveProfileBio(profile.bio);
      })
      .catch(() => {
        // Offline: the look saved in this browser stands in.
      });
    return () => {
      alive = false;
    };
  }, [cloudAccount]);

  useEffect(() => {
    if (!cloudAccount) return;
    void refreshFriends();
  }, [cloudAccount, refreshFriends]);

  // The Friends section reads Pour accounts and their saved looks from the server.
  useEffect(() => {
    if (!communityOpen || communityTab !== "friends") return;
    let alive = true;
    setPeopleLoading(true);
    setFriendError(null);
    void fetchUsers()
      .then((users) => {
        if (alive) setPeopleUsers(users);
      })
      .catch(() => {
        // The local community makers still fill the People shelf.
      })
      .finally(() => {
        if (alive) setPeopleLoading(false);
      });
    if (cloudAccount) void refreshFriends();
    return () => {
      alive = false;
    };
  }, [communityOpen, communityTab, cloudAccount, refreshFriends]);

  // Open one maker's public profile. A real account fills its saved look here;
  // a maker without an account keeps the steady look picked from their handle.
  useEffect(() => {
    if (!creatorHandle) {
      setCreatorProfile(null);
      setFriendError(null);
      return;
    }
    let alive = true;
    setFriendError(null);
    void fetchUserProfile(creatorHandle)
      .then((profile) => {
        if (alive) setCreatorProfile(profile);
      })
      .catch(() => {
        if (alive) setCreatorProfile(null);
      });
    return () => {
      alive = false;
    };
  }, [creatorHandle]);

  // One game reward goes to the wallet. A guest banks it here at once; for a
  // signed-in person the server adds it once per reward id.
  const earnPoints = useCallback(
    (kind: EarnKind, eventId: string) => {
      if (!cloudAccount) {
        setWallet((current) => {
          const next = walletAfterEarn(current, kind);
          saveGuestWallet(next);
          return next;
        });
        return;
      }
      void claimPoints(kind, eventId)
        .then(({ wallet: next }) => setWallet(next))
        .catch(() => {
          // A failed claim leaves the wallet as it was.
        });
    },
    [cloudAccount],
  );

  // Final score of a one-minute round goes to the wallet once. A guest banks
  // it here; a signed-in player uses the server, which caps the amount.
  const earnScore = useCallback(
    (amount: number, eventId: string) => {
      const points = Number.isFinite(amount) ? Math.max(0, Math.floor(amount)) : 0;
      if (points <= 0) return;
      if (!cloudAccount) {
        setWallet((current) => {
          const next = walletAfterScore(current, points);
          saveGuestWallet(next);
          return next;
        });
        return;
      }
      void claimScorePoints(points, eventId)
        .then(({ wallet: next }) => setWallet(next))
        .catch(() => {
          // A failed claim leaves the wallet as it was.
        });
    },
    [cloudAccount],
  );

  const openPay = (mode: PayMode) => {
    setProcessing(false);
    setPay(mode);
    pushNav({ overlay: { kind: "pay", mode } });
  };

  const confirmPay = () => {
    // Simulated checkout: no billing provider, the subscription is stored locally.
    setProcessing(true);
    payTimer.current = setTimeout(() => {
      payTimer.current = null;
      store("pourPlus", "1");
      setAccess((a) => ({ ...a, unlocked: true }));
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
    // Community and live rooms are Pour Plus, so ending the demo closes them too.
    setCommunityOpen(false);
    setTogetherOpen(false);
    setSpeedPourOpen(false);
    setProfileOpen(false);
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
  // A saved drink sits in the book under a "custom-" id. Both forms point to the
  // same mix, so a row from the book opens and removes the drink you saved.
  const personalDrinkForId = (id: string) =>
    personalMadeDrinks.find((drink) => drink.id === id || `custom-${drink.id}` === id);
  // Taking a drink off the list: it leaves the book, the rail's flyout and any favourites,
  // and stays off until it is put back by clearing this browser's save.
  const removeRecipe = (id: string) => {
    // The drinks the free app comes with, and the open season's drinks, stay put.
    if (KEPT_RECIPE_IDS.has(id)) return;
    const personal = personalDrinkForId(id);
    if (personal) {
      removePersonalDrink(personal.id);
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
  // A drink leaves the book from its own page, then the shelf it came from shows again.
  const removeOpenMadeDrink = () => {
    if (!selectedMadeDrink) return;
    removeRecipe(`custom-${selectedMadeDrink.id}`);
    returnToBook();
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
    setTogetherOpen(false);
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

  // Jump from the profile panel to one shelf of the Community sections.
  const openCommunityTab = (tab: CommunityTab) => {
    setCommunityTab(tab);
    if (!communityOpen) {
      chooseFilter("comm");
      return;
    }
    setProfileOpen(false);
    popNavIfTop((top) => top.overlay?.kind === "profile");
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
  // The game tells both back steps how to leave, so a live race asks first.
  const togetherBackRef = useRef<TogetherBackHandler>({
    step: () => {},
    interceptHistoryBack: () => false,
    dismiss: () => {},
  });
  // Speed Pour does the same for its own exit prompt.
  const speedPourBackRef = useRef<SpeedPourBackHandler>({
    step: () => {},
    interceptHistoryBack: () => false,
  });
  // One list of every layer above a category's first window, the top one first.
  // The back step closes the first open layer here. The Recipes reset clears all of
  // them. Add a new layer here once, and both paths know it.
  type Layer = { open: boolean; close: () => void; clear?: () => void };
  const layersAbove: Layer[] = [
    {
      // Speed Pour covers the games menu. A back step asks the game first.
      open: speedPourOpen,
      close: () => speedPourBackRef.current.step(),
      clear: () => setSpeedPourOpen(false),
    },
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
      open: Boolean(creatorHandle),
      close: () => closeCreatorProfile(),
      clear: () => setCreatorHandle(null),
    },
    {
      open: Boolean(pay),
      close: () => closePayModal(),
      clear: () => setPay(null),
    },
    {
      open: Boolean(marketTargetId),
      close: () => closeMarket(),
      clear: () => {
        setMarketTargetId(null);
        setMarketStage("confirm");
        setMarketError(null);
        setMarketReceipt(null);
      },
    },
    {
      open: Boolean(shopTargetId),
      close: () => closeShopModal(),
      clear: () => {
        setShopTargetId(null);
        setShopStage("confirm");
        setShopError(null);
      },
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
    { open: sideOpen, close: () => setSideOpen(false) },
    {
      open: profileOpen,
      close: () => closeProfilePanel(),
      clear: () => {
        setProfileOpen(false);
      },
    },
    {
      // The game covers the menu, so back reaches it before the book underneath.
      open: togetherOpen,
      close: () => togetherBackRef.current.step(),
      // The long-absence reset closes the game without asking and leaves any room.
      clear: () => {
        togetherBackRef.current.dismiss();
        setTogetherOpen(false);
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
    // A live Speed Pour shift catches the browser back step, asks first, and puts
    // its own history entry back, so the next step asks again.
    if (speedPourOpen && speedPourBackRef.current.interceptHistoryBack()) {
      const top = navStackRef.current[navSeqRef.current];
      if (top && top.overlay?.kind === "speedPour") {
        writeHistoryEntry("pushState", { ...top, seq: top.seq });
        speedPourBackRef.current.step();
        return;
      }
    }
    // A live room or race catches the browser back step, asks first, and puts its
    // own history entry back, so the next step asks again.
    if (togetherOpen && togetherBackRef.current.interceptHistoryBack()) {
      const top = navStackRef.current[navSeqRef.current];
      if (top && top.screen === "together") {
        writeHistoryEntry("pushState", { ...top, seq: top.seq });
        togetherBackRef.current.step();
        return;
      }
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
    setMarketTargetId(incoming.overlay?.kind === "market" ? incoming.overlay.drinkId : null);
    setShopTargetId(incoming.overlay?.kind === "shop" ? incoming.overlay.itemId : null);
    setShopStage("confirm");
    setShopError(null);
    setCreatorHandle(incoming.overlay?.kind === "maker" ? incoming.overlay.handle : null);
    setProfileOpen(incoming.overlay?.kind === "profile");
    setSpeedPourOpen(incoming.overlay?.kind === "speedPour");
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
    setTogetherOpen(incoming.screen === "together");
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
    const personal = personalDrinkForId(id);
    if (personal) {
      const isBoozy = characterOfRecipe(savedDrinkToRecipe(personal)).boozy;
      openMadeDrink(personal, !isBoozy);
      return;
    }
    const selectedRecipe = RECIPES.find((item) => item.id === id);
    // Seasonal drinks ask for Pour Plus before the glass shows. Community drinks are free.
    if (selectedRecipe && !access.unlocked && needsSubscription(selectedRecipe)) {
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

  const pinnedCustomDrinks = personalMadeDrinks.filter((drink) => pinnedCustomDrinkIds.includes(drink.id));
  // A closed seasonal window takes its drinks out of the rail too.
  const inSeason = (recipe: Recipe) => !recipe.seasonal || isSeasonalVisible(recipe, seasonalNow);
  const pinnedRecipes = pinnedRecipeIds
    .map((id) => RECIPES.find((entry) => entry.id === id))
    .filter((entry): entry is (typeof RECIPES)[number] => Boolean(entry && inSeason(entry)));
  const railFavorites = favoriteDrinkIds
    .map((id) => RECIPES.find((entry) => entry.id === id))
    .filter((entry): entry is Recipe => Boolean(entry && inSeason(entry)));

  const anyPurchase = access.unlocked || access.owned.length > 0;
  // Everything the community has to offer, in one ranked list. The named recipes start
  // with a score of their own so they rank above a fresh mix; a heart moves a drink up.
  // A shared mix with no time in its id takes a fixed early date, so it sorts last.
  const HOUSE_ADDED = Date.UTC(2024, 0, 1);
  const cloudCommunityEntries = cloudDrinks.map((drink) => ({
    ...drink,
    detail: `${drink.method === "shake" ? "Shaken" : "Stirred"} · ${drink.glass} · ${drink.totalOz} oz`,
    // The server count already holds this phone's own heart.
    base: Math.max(0, drink.likes - (likedDrinks.includes(drink.id) ? 1 : 0)),
    keptBy: drink.downloads,
    added: drink.addedAt,
    open: () => openMadeDrink(drink, true),
  }));
  const communityEntries = [
    ...cloudCommunityEntries,
    ...communityMadeDrinks.map((drink) => ({
      ...drink,
      by: drink.by ?? "a guest",
      detail: `${drink.method === "shake" ? "Shaken" : "Stirred"} · ${drink.glass} · ${drink.totalOz} oz`,
      // A mix shared on this phone has no crowd counts to show.
      base: 0,
      keptBy: 0,
      // Ids are minted from Date.now(), so a shared mix sorts by when it arrived.
      added: Number(drink.id.split("-")[0]) || HOUSE_ADDED,
      open: () => openMadeDrink(drink, true),
    })),
  ]
    .map((entry) => ({ ...entry, likes: entry.base + (likedDrinks.includes(entry.id) ? 1 : 0) }));
  // How many people have kept a drink on their own shelf. A drink you have downloaded
  // counts one more, so the number moves with your own shelf.
  const downloadsFor = (entry: { id: string; keptBy: number }) =>
    entry.keptBy + (downloadedDrinks.some((kept) => kept.id === entry.id) ? 1 : 0);

  // The community market. A recipe is yours when you bought it, kept it from an
  // older build, or shared it yourself. Every recipe costs the same in points.
  const ownsMarketRecipe = (id: string) =>
    wallet.bought.includes(id) ||
    downloadedDrinks.some((kept) => kept.id === id) ||
    mySharedDrinks.some((drink) => drink.id === id);
  const marketEntry = marketTargetId
    ? communityEntries.find((entry) => entry.id === marketTargetId) ?? null
    : null;

  const openMarket = (drinkId: string) => {
    setMarketTargetId(drinkId);
    setMarketStage("confirm");
    setMarketError(null);
    setMarketReceipt(null);
    pushNav({ overlay: { kind: "market", drinkId } });
  };

  const confirmMarketBuy = async () => {
    if (!marketEntry || marketStage === "buying") return;
    const entry = marketEntry;
    const creator = entry.by ?? "a guest";
    if (ownsMarketRecipe(entry.id) || !canAfford(wallet.points)) return;
    setMarketError(null);
    if (cloudAccount && entry.id.startsWith("cloud-")) {
      setMarketStage("buying");
      try {
        const answer = await buyMarketRecipe(entry.id);
        setWallet(answer.wallet);
        downloadCommunityDrink(entry);
        setMarketReceipt({ creator: answer.creator, points: answer.price });
        setMarketStage("done");
      } catch (reason) {
        setMarketStage("confirm");
        setMarketError(
          reason instanceof Error ? reason.message : "The purchase did not go through. Try again.",
        );
      }
      return;
    }
    // A guest buys with the wallet in this browser.
    const next = walletAfterBuy(wallet, entry.id);
    if (!next) {
      setMarketError(`You need ${pointsShort(wallet.points)} more points for this recipe.`);
      return;
    }
    saveGuestWallet(next);
    setWallet(next);
    downloadCommunityDrink(entry);
    setMarketReceipt({ creator, points: RECIPE_PRICE });
    setMarketStage("done");
  };

  // From an empty wallet: close the market and open the games to earn points.
  const goEarnPoints = () => {
    closeMarket();
    closeCommunity();
    setProfileOpen(false);
    cancelBookGather();
    setSideOpen(false);
    setListOpen(false);
    setPinPickerOpen(false);
    setTogetherOpen(true);
    setAllDrinksOpen(false);
    setBookListOpen(false);
    setSelectedMadeDrink(null);
    setOpenedFromCommunity(false);
    setOpenedFromBook(false);
    setOpenedFromBookMenu(false);
    pushNav({
      screen: "together",
      filter: activeFilter,
      bookListOpen: false,
      drinkId: activeDrinkId,
      selectedMadeDrink: null,
      openedFromCommunity: false,
      openedFromBook: false,
      openedFromBookMenu: false,
      overlay: null,
    });
  };
  // A public maker profile holds their shared drinks, the hearts those drinks have,
  // and the downloads they have earned. It is read-only.
  const creatorDrinks = creatorHandle
    ? [...communityEntries]
        .filter((entry) => normalizeHandle(entry.by ?? "") === normalizeHandle(creatorHandle))
        .sort((a, b) => b.likes - a.likes || a.id.localeCompare(b.id))
    : [];
  const creatorHearts = creatorDrinks.reduce((sum, entry) => sum + entry.likes, 0);
  const creatorDownloads = creatorDrinks.reduce((sum, entry) => sum + downloadsFor(entry), 0);

  // The shop. A purchase spends points once, then the item goes straight on
  // the profile. A signed-in person pays on the server; a guest pays locally.
  const shopTarget = shopTargetId ? findShopItem(shopTargetId) : null;

  const applyIcon = (icon: ProfileIconId) => {
    setProfilePic(icon);
    saveProfileIcon(icon);
    persistProfileLook({ icon, theme: profileTheme, glassSkin, bio: profileBio, bartender: bartenderLook });
  };

  const applyBartenderLook = (next: BartenderLook) => {
    setBartenderLook(next);
    setBartenderDraft(null);
    setBartenderJustSaved(false);
    saveBartenderLook(next);
    persistProfileLook({ icon: profilePic, theme: profileTheme, glassSkin, bio: profileBio, bartender: next });
  };

  const changeBartenderDraft = (next: BartenderLook) => {
    setBartenderDraft(next);
    setBartenderJustSaved(false);
  };

  const saveBartenderDraft = () => {
    applyBartenderLook(bartenderDraft ?? bartenderLook);
    setBartenderJustSaved(true);
  };

  const applyTheme = (theme: ProfileThemeId) => {
    setProfileTheme(theme);
    saveProfileTheme(theme);
    persistProfileLook({ icon: profilePic, theme, glassSkin, bio: profileBio, bartender: bartenderLook });
  };

  const applyGlassSkin = (skin: GlassSkinId) => {
    setGlassSkin(skin);
    saveGlassSkin(skin);
    persistProfileLook({ icon: profilePic, theme: profileTheme, glassSkin: skin, bio: profileBio, bartender: bartenderLook });
  };

  const applyBio = (bio: string) => {
    const next = bio.slice(0, PROFILE_BIO_MAX);
    setProfileBio(next);
    saveProfileBio(next);
  };

  const saveBioToCloud = () => {
    persistProfileLook({ icon: profilePic, theme: profileTheme, glassSkin, bio: profileBio, bartender: bartenderLook });
  };

  const applyShopItem = (item: ShopItem) => {
    if (item.kind === "skin") applyGlassSkin(item.refId as GlassSkinId);
    else if (item.kind === "icon") applyIcon(item.refId as ProfileIconId);
    else if (item.kind === "theme") applyTheme(item.refId as ProfileThemeId);
    else if (item.kind === "flair") applyBartenderLook({ ...bartenderLook, flair: item.refId as FlairId });
    else applyBartenderLook({ ...bartenderLook, outfit: item.refId as OutfitId });
  };

  const equipShopItem = (item: ShopItem) => {
    if (!ownsShopItem(wallet.bought, item.id)) return;
    applyShopItem(item);
  };

  const openShopBuy = (item: ShopItem) => {
    if (ownsShopItem(wallet.bought, item.id)) {
      applyShopItem(item);
      return;
    }
    setShopTargetId(item.id);
    setShopStage("confirm");
    setShopError(null);
    pushNav({ overlay: { kind: "shop", itemId: item.id } });
  };

  const confirmShopBuy = async () => {
    if (!shopTarget || shopStage === "buying") return;
    if (ownsShopItem(wallet.bought, shopTarget.id)) {
      applyShopItem(shopTarget);
      setShopStage("done");
      return;
    }
    if (!canAfford(wallet.points, shopTarget.price)) {
      setShopError(
        `You need ${pointsShort(wallet.points, shopTarget.price)} more points for this item.`,
      );
      return;
    }
    setShopError(null);
    if (cloudAccount) {
      setShopStage("buying");
      try {
        const answer = await buyShopItem(shopTarget.id);
        setWallet(answer.wallet);
        applyShopItem(shopTarget);
        setShopStage("done");
      } catch (reason) {
        setShopStage("confirm");
        setShopError(
          reason instanceof Error ? reason.message : "The purchase did not go through. Try again.",
        );
      }
      return;
    }
    const next = walletAfterBuy(wallet, shopTarget.id, shopTarget.price);
    if (!next) {
      setShopError("You do not have enough points for this item.");
      return;
    }
    saveGuestWallet(next);
    setWallet(next);
    applyShopItem(shopTarget);
    setShopStage("done");
  };

  // From a short wallet: close the shop and open the games to earn points.
  const earnFromShop = () => {
    setShopTargetId(null);
    setShopStage("confirm");
    setShopError(null);
    goEarnPoints();
  };

  // Friends: a signed-in person uses the server, a guest uses this browser.
  const friendLists = cloudAccount
    ? {
        friends: friendsState.friends.map((person) => normalizeHandle(person.handle)).filter(Boolean),
        incoming: friendsState.incoming.map((person) => normalizeHandle(person.handle)).filter(Boolean),
        outgoing: friendsState.outgoing.map((person) => normalizeHandle(person.handle)).filter(Boolean),
      }
    : { friends: guestFriends, incoming: [], outgoing: [] };
  const selfHandle = cloudAccount ? normalizeHandle(`@${cloudAccount.handle}`) : undefined;
  const relationshipOf = (handle: string): Relationship =>
    relationshipFor(handle, friendLists, selfHandle);
  const friendsCount = cloudAccount ? friendsState.friends.length : guestFriends.length;
  const incomingCount = cloudAccount ? friendsState.incoming.length : 0;

  // Everyone you can visit: Pour accounts first, then the makers on the board.
  const peopleMap = new Map<string, PersonProfile>();
  for (const entry of communityEntries) {
    const handle = normalizeHandle(entry.by ?? "");
    if (!handle) continue;
    const prev = peopleMap.get(handle);
    const base: PersonProfile =
      prev ?? { ...derivedProfileFor(handle), drinks: 0, hearts: 0, downloads: 0, friends: 0 };
    peopleMap.set(handle, {
      ...base,
      drinks: base.drinks + 1,
      hearts: base.hearts + entry.likes,
      downloads: base.downloads + downloadsFor(entry),
    });
  }
  for (const real of peopleUsers) {
    const handle = normalizeHandle(real.handle);
    if (!handle) continue;
    const prev = peopleMap.get(handle);
    peopleMap.set(handle, {
      handle,
      name: real.name || prev?.name || nameFromHandle(handle),
      icon: real.icon,
      bartender: real.bartender,
      theme: real.theme,
      glassSkin: real.glassSkin,
      bio: real.bio || prev?.bio || "Sharing drinks on Pour.",
      real: true,
      drinks: Math.max(real.drinks, prev?.drinks ?? 0),
      hearts: Math.max(real.hearts, prev?.hearts ?? 0),
      downloads: Math.max(real.downloads, prev?.downloads ?? 0),
      friends: Math.max(real.friends, prev?.friends ?? 0),
    });
  }
  if (selfHandle) peopleMap.delete(selfHandle);
  const peopleDirectory = [...peopleMap.values()].sort(
    (a, b) =>
      Number(Boolean(b.real)) - Number(Boolean(a.real)) ||
      b.drinks - a.drinks ||
      a.name.localeCompare(b.name),
  );

  const respondToFriend = (rawHandle: string, accept: boolean) => {
    const handle = normalizeHandle(rawHandle);
    if (!handle || !cloudAccount) return;
    setFriendBusy(handle);
    setFriendError(null);
    void respondFriendRequest(handle, accept)
      .then(() => refreshFriends())
      .catch((reason) =>
        setFriendError(
          reason instanceof Error ? reason.message : "The friend request did not go through.",
        ),
      )
      .finally(() => setFriendBusy(null));
  };

  const handleFriendAction = (rawHandle: string) => {
    const handle = normalizeHandle(rawHandle);
    if (!handle) return;
    const relationship = relationshipOf(handle);
    if (relationship === "self") return;
    if (!cloudAccount) {
      setGuestFriends((current) => {
        const next = current.includes(handle)
          ? current.filter((item) => item !== handle)
          : [...current, handle];
        saveGuestFriends(next);
        return next;
      });
      return;
    }
    if (relationship === "incoming") {
      respondToFriend(handle, true);
      return;
    }
    setFriendBusy(handle);
    setFriendError(null);
    const request =
      relationship === "outgoing" || relationship === "friends"
        ? removeFriend(handle)
        : sendFriendRequest(handle);
    void request
      .then(() => refreshFriends())
      .catch((reason) =>
        setFriendError(
          reason instanceof Error ? reason.message : "The friend action did not go through.",
        ),
      )
      .finally(() => setFriendBusy(null));
  };

  const declineFriend = (rawHandle: string) => {
    const handle = normalizeHandle(rawHandle);
    if (!handle) return;
    respondToFriend(handle, false);
  };

  // The public card for the open maker: server look when present, else the
  // steady look made from their handle, always with their board stats.
  const activeCreator: PersonProfile | null = creatorHandle
    ? (() => {
        const handle = normalizeHandle(creatorHandle);
        const listed = peopleDirectory.find((person) => person.handle === handle);
        if (creatorProfile && normalizeHandle(creatorProfile.handle) === handle) {
          return {
            handle,
            name: creatorProfile.name || listed?.name || nameFromHandle(handle),
            icon: creatorProfile.icon,
            bartender: creatorProfile.bartender,
            theme: creatorProfile.theme,
            glassSkin: creatorProfile.glassSkin,
            bio: creatorProfile.bio || listed?.bio || "Sharing drinks on Pour.",
            real: true,
            drinks: Math.max(creatorProfile.drinks, creatorDrinks.length),
            hearts: Math.max(creatorProfile.hearts, creatorHearts),
            downloads: Math.max(creatorProfile.downloads, creatorDownloads),
            friends: Math.max(creatorProfile.friends, listed?.friends ?? 0),
          };
        }
        const derived = derivedProfileFor(handle);
        return {
          ...derived,
          drinks: Math.max(creatorDrinks.length, listed?.drinks ?? 0),
          hearts: Math.max(creatorHearts, listed?.hearts ?? 0),
          downloads: Math.max(creatorDownloads, listed?.downloads ?? 0),
          friends: listed?.friends ?? 0,
        };
      })()
    : null;
  // Ties fall back to the id, never the name, so nothing here sorts alphabetically.
  const communityLoved = [...communityEntries].sort((a, b) => b.likes - a.likes || a.id.localeCompare(b.id));
  const communityDownloaded = [...communityEntries].sort(
    (a, b) => downloadsFor(b) - downloadsFor(a) || a.id.localeCompare(b.id),
  );
  // Top rising weighs hearts against how long a drink has been out, so a newer
  // drink with a warm crowd can pass an older favourite.
  const newestAdded = Math.max(...communityEntries.map((entry) => entry.added));
  const risingScore = (entry: { likes: number; added: number }) =>
    entry.likes / (1 + (newestAdded - entry.added) / 3600000);
  const communityRising = [...communityEntries].sort(
    (a, b) => risingScore(b) - risingScore(a) || a.id.localeCompare(b.id),
  );
  const communityRecent = [...communityEntries].sort((a, b) => b.added - a.added);
  // Loved ranks by hearts, Rising by hearts per hour, Downloaded by how many kept
  // it, Most recent by arrival; the board opens with ten and adds twenty-five.
  const communityOrdered =
    communitySort === "recent"
      ? communityRecent
      : communitySort === "downloaded"
        ? communityDownloaded
        : communitySort === "rising"
          ? communityRising
          : communityLoved;
  // Every shared drink stays on the board, whether or not it is already in your downloads.
  const communityListed = communityOrdered;
  // A search matches the drink's name or the handle of the person who shared it,
  // so a name finds a drink and a handle finds everything that person shared.
  const communityQuery = communitySearch.trim().toLowerCase();
  const communityMatches = communityQuery
    ? communityListed.filter((entry) => `${entry.name} ${entry.by ?? ""}`.toLowerCase().includes(communityQuery))
    : communityListed;
  const communityBoard = communityMatches.slice(0, communityShown);
  // How many people downloaded the drinks you shared. Community drinks are free,
  // so there are no sales to count.
  const servedCount = communityEntries
    .filter((entry) => mySharedDrinks.some((drink) => drink.id === entry.id))
    .reduce((sum, entry) => sum + entry.keptBy, 0);
  // The hearts other people gave the drinks you shared, as the board counts them.
  const receivedLikes = communityEntries
    .filter((entry) => mySharedDrinks.some((drink) => drink.id === entry.id))
    .reduce((sum, entry) => sum + entry.likes, 0);

  // The book holds the drinks that come with Pour, plus the drinks you save yourself.
  const bookRecipes = useMemo(
    () => [
      ...RECIPES.filter((drink) => FREE_DRINK_IDS.has(drink.id)),
      ...personalMadeDrinks.map((drink) => savedDrinkToRecipe(drink)),
    ],
    [personalMadeDrinks],
  );
  // The free drinks lead, then anything else that cannot be removed, then your
  // removable drinks. Every book list uses this order.
  const bookDrinkRank = (item: Recipe) =>
    DEFAULT_RECIPE_IDS.has(item.id) ? 0 : KEPT_RECIPE_IDS.has(item.id) ? 1 : 2;
  // What the drink picker lists: the book's drinks, narrowed by the search beside its heading.
  const pinQuery = pinSearch.trim().toLowerCase();
  const pickerRecipes = [...bookRecipes]
    .filter((entry) => DEFAULT_RECIPE_IDS.has(entry.id) || !removedRecipeIds.includes(entry.id))
    .filter((entry) => !pinQuery || entry.name.toLowerCase().includes(pinQuery))
    .sort((a, b) => bookDrinkRank(a) - bookDrinkRank(b) || a.name.localeCompare(b.name));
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
  // A saved drink keeps the shelf its maker chose, even when its ingredients would
  // let it read as another category.
  const personalShelves = useMemo(() => {
    const shelves = new Map<string, string>();
    for (const drink of personalMadeDrinks) {
      if (drink.categoryId) shelves.set(`custom-${drink.id}`, drink.categoryId);
    }
    return shelves;
  }, [personalMadeDrinks]);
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
    if (bookFilter === "boozy") {
      // Boozy leads with the ten iconic cocktails, then any free or saved drink that reads boozy.
      const cocktails = RECIPES.filter((item) => ICONIC_COCKTAIL_IDS.has(item.id) && isVisible(item.id));
      return [...cocktails, ...bookRecipes.filter((item) => matchesFilter(item, "boozy") && isVisible(item.id))];
    }
    if (bookFilter === "all") return bookRecipes.filter((item) => isVisible(item.id));
    return bookRecipes.filter((item) => {
      if (!isVisible(item.id)) return false;
      const shelf = personalShelves.get(item.id);
      return shelf ? shelf === bookFilter : matchesFilter(item, bookFilter);
    });
  }, [bookRecipes, customCategory, bookFilter, removedRecipeIds, seasonalNow, personalShelves]);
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
  // The free drinks and other kept drinks fill the list first. A drink you can
  // remove always sits below them, never beside the last free drink.
  // In Seasonal, drinks without alcohol come first and drinks with alcohol always sit at the bottom.
  const seasonalList = bookFilter === "seasonal";
  const sortedFoundRecipes = [...foundRecipes].sort(
    (a, b) =>
      (seasonalList ? Number(isAlcoholic(a)) - Number(isAlcoholic(b)) : 0) ||
      bookDrinkRank(a) - bookDrinkRank(b) ||
      Number(isLocked(a, access)) - Number(isLocked(b, access)) ||
      a.name.localeCompare(b.name),
  );
  const firstRemovableIndex = sortedFoundRecipes.findIndex((item) => bookDrinkRank(item) === 2);
  // The book always calls itself Recipes: the category chips carry the choice.
  const bookHeading = "Recipes";
  // The bubble at the top of a category's drinks screen mirrors its menu chip.
  const bookCategoryOption = allFilters.find((option) => option.id === bookFilter);
  const bookCategoryLabel = customCategory?.label ?? bookCategoryOption?.label ?? "All drinks";
  const bookCategorySub = customCategory ? "Yours" : bookCategoryOption?.sub ?? "Every recipe";
  // The book's honeycomb, split around the drink list that sits between Sweet and Sodas.
  // The book's honeycomb holds the drink shelves; Community and Alcoholic are screens of their own.
  const bookBubbles = allFilters.filter((f) => !f.paid && f.id !== "comm");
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
        showingBook || showingCommunity || customOpen || togetherOpen || recipeOpen ? "frame-open" : "",
        recipeOpen ? "drink-open" : "",
      ].filter(Boolean).join(" ")}
      data-glass-skin={glassSkin}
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
          <h2 id="pay-title">Pour Plus</h2>
          <p className="price">
            {SUBSCRIPTION_PRICE} <small>per month</small>
          </p>
          <p className="mmsg">
            Unlock Community recipes and the recipe market, live-player races, every alcoholic and Seasonal
            recipe, the Boozy and Alcoholic sections, and the advanced helper. Cancel any time. This is a demo
            checkout, so no real payment is taken.
          </p>
          <p className="mmsg support-reason">{SUBSCRIPTION_REASON}</p>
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
              {processing ? "Processing…" : `Subscribe for ${SUBSCRIPTION_PRICE}/mo (demo)`}
            </button>
          </div>
        </div>
      </div>

      {marketEntry ? (
        <div
          className="modal open market-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="market-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && marketStage !== "buying") closeMarket();
          }}
        >
          <div className="mbox market-box">
            {marketStage === "done" && marketReceipt ? (
              <div className="market-win" role="status">
                <p className="market-kicker">Community market</p>
                <h2 id="market-title">Recipe unlocked!</h2>
                <div className="market-burst" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <span className="market-coin">+{marketReceipt.points}</span>
                </div>
                <p className="market-win-name">{marketEntry.name} is now on your shelf.</p>
                <p className="market-receipt">
                  <CoinIcon /> {marketReceipt.points} points sent to {marketReceipt.creator}
                </p>
                <p className="mmsg">
                  Every purchase pays the recipe's maker. Enjoy your pour, and thank {marketReceipt.creator} for sharing.
                </p>
                <div className="mrow">
                  <button type="button" className="buy market-done" onClick={closeMarket}>
                    Keep browsing
                  </button>
                </div>
              </div>
            ) : (
              (() => {
                const owned = ownsMarketRecipe(marketEntry.id);
                const affordable = canAfford(wallet.points);
                const madeBy = marketEntry.by ?? "a guest";
                const short = pointsShort(wallet.points);
                return (
                  <>
                    <p className="market-kicker">Community market</p>
                    <h2 id="market-title">{marketEntry.name}</h2>
                    <p className="market-by">by {madeBy}</p>
                    <p className="market-price">
                      <CoinIcon /> {RECIPE_PRICE} <small>points</small>
                    </p>
                    <p className="mmsg">
                      {owned
                        ? "This recipe is already yours."
                        : `All ${RECIPE_PRICE} points go to ${madeBy}. You have ${wallet.points} points in your wallet.`}
                    </p>
                    {!owned && !affordable ? (
                      <p className="market-error" role="alert">
                        You need {short} more points. Play a game to earn points, then come back.
                      </p>
                    ) : null}
                    {marketError ? (
                      <p className="market-error" role="alert">
                        {marketError}
                      </p>
                    ) : null}
                    <div className="mrow">
                      <button
                        type="button"
                        className="chip"
                        onClick={closeMarket}
                        disabled={marketStage === "buying"}
                      >
                        Keep browsing
                      </button>
                      {owned ? (
                        <button type="button" className="buy" onClick={closeMarket}>
                          Keep browsing
                        </button>
                      ) : affordable ? (
                        <button
                          type="button"
                          className="buy"
                          disabled={marketStage === "buying"}
                          onClick={() => void confirmMarketBuy()}
                        >
                          {marketStage === "buying" ? "Sending points…" : `Buy for ${RECIPE_PRICE} points`}
                        </button>
                      ) : (
                        <button type="button" className="buy market-earn" onClick={goEarnPoints}>
                          Earn points
                        </button>
                      )}
                    </div>
                  </>
                );
              })()
            )}
          </div>
        </div>
      ) : null}

      {shopTarget ? (
        <div
          className="modal open shop-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="shop-buy-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && shopStage !== "buying") closeShopModal();
          }}
        >
          <div className="mbox market-box shop-box">
            {shopStage === "done" ? (
              <div className="market-win shop-win" role="status">
                <p className="market-kicker">Community shop</p>
                <h2 id="shop-buy-title">Added to your collection!</h2>
                <div className="market-burst" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <span className="market-coin">+1</span>
                </div>
                <p className="market-win-name">{shopTarget.name} is now yours and ready to use.</p>
                <p className="mmsg">
                  {shopTarget.kind === "skin"
                    ? "Your glasses wear the new skin on every menu."
                    : shopTarget.kind === "icon"
                      ? "Your new profile icon is on every menu."
                      : shopTarget.kind === "flair"
                        ? "Your bartender wears the new flair, and your profile shines with it."
                        : shopTarget.kind === "outfit"
                          ? "Your bartender changes into the new outfit on your profile."
                          : "Your profile wears the new theme. Other people see it when they open your card."}
                </p>
                <div className="mrow">
                  <button type="button" className="buy market-done" onClick={closeShopModal}>
                    Keep browsing
                  </button>
                </div>
              </div>
            ) : (
              (() => {
                const owned = ownsShopItem(wallet.bought, shopTarget.id);
                const affordable = canAfford(wallet.points, shopTarget.price);
                const short = pointsShort(wallet.points, shopTarget.price);
                return (
                  <>
                    <p className="market-kicker">Community shop</p>
                    <h2 id="shop-buy-title">{shopTarget.name}</h2>
                    <p className="market-by">
                      {shopTarget.kind === "skin"
                        ? "Glass skin"
                        : shopTarget.kind === "icon"
                          ? "Custom profile icon"
                          : shopTarget.kind === "flair"
                            ? "Bartender flair"
                            : shopTarget.kind === "outfit"
                              ? "Bartender clothing"
                              : "Profile theme"}
                    </p>
                    <p className="market-price">
                      <CoinIcon /> {shopTarget.price} <small>points</small>
                    </p>
                    <p className="mmsg">
                      {owned
                        ? "This item is already yours."
                        : `${shopTarget.blurb} You have ${wallet.points} points in your wallet.`}
                    </p>
                    {!owned && !affordable ? (
                      <p className="market-error" role="alert">
                        You need {short} more points. Play a game to earn points, then come back.
                      </p>
                    ) : null}
                    {shopError ? (
                      <p className="market-error" role="alert">
                        {shopError}
                      </p>
                    ) : null}
                    <div className="mrow">
                      <button
                        type="button"
                        className="chip"
                        onClick={closeShopModal}
                        disabled={shopStage === "buying"}
                      >
                        Keep browsing
                      </button>
                      {owned ? (
                        <button
                          type="button"
                          className="buy"
                          onClick={() => {
                            equipShopItem(shopTarget);
                            closeShopModal();
                          }}
                        >
                          Equip
                        </button>
                      ) : affordable ? (
                        <button
                          type="button"
                          className="buy"
                          disabled={shopStage === "buying"}
                          onClick={() => void confirmShopBuy()}
                        >
                          {shopStage === "buying"
                            ? "Sending points…"
                            : `Buy for ${shopTarget.price} points`}
                        </button>
                      ) : (
                        <button type="button" className="buy market-earn" onClick={earnFromShop}>
                          Earn points
                        </button>
                      )}
                    </div>
                  </>
                );
              })()
            )}
          </div>
        </div>
      ) : null}

      {creatorHandle && activeCreator ? (
        <PublicProfileCard
          handle={creatorHandle}
          profile={activeCreator}
          relationship={relationshipOf(creatorHandle)}
          guest={!cloudAccount}
          friendBusy={friendBusy === normalizeHandle(creatorHandle)}
          friendError={friendError}
          drinks={creatorDrinks.map((entry) => ({
            id: entry.id,
            name: entry.name,
            detail: entry.detail,
            likes: entry.likes,
            liked: likedDrinks.includes(entry.id),
            open: entry.open,
          }))}
          onFriendAction={handleFriendAction}
          onDeclineFriend={declineFriend}
          onClose={closeCreatorProfile}
          onOpenDrink={(entry) => {
            setCreatorHandle(null);
            entry.open();
          }}
          dialogRef={creatorDialogRef}
          closeButtonRef={creatorCloseButton}
        />
      ) : null}

      {communityOpen && !togetherOpen && access.unlocked ? (
      <div
          className="community-screen"
          role="region"
          aria-label="Community: recipes, bartender studio, shop and friends"
        >
          <div className="community-menu">
            <header className="community-heading">
              <p>Pour</p>
              <h1 id="community-title">Community</h1>
              <span>Recipes, bartender studio, shop and friends.</span>
              <p className="community-market-note">
                Community market: every recipe costs {RECIPE_PRICE} points, and all {RECIPE_PRICE} go to its maker.
              </p>
              <div className="community-wallet" aria-label={`Your wallet: ${wallet.points} points`}>
                <CoinIcon />
                <strong>{wallet.points}</strong>
                <span>points</span>
              </div>
            </header>
            <div className="community-sections" role="tablist" aria-label="Community sections">
              {(
                [
                  { id: "recipes", label: "Recipes", blurb: "Community drinks", Icon: BookOpen },
                  { id: "bartender", label: "Bartender", blurb: "Create your look", Icon: UserRound },
                  { id: "shop", label: "Shop", blurb: "Skins, icons and themes", Icon: ShoppingBag },
                  { id: "friends", label: "Friends", blurb: "People and requests", Icon: Users },
                ] as const
              ).map(({ id, label, blurb, Icon }) => {
                const active = communitySection === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    id={`community-section-${id}`}
                    className={active ? "community-section-tab active" : "community-section-tab"}
                    aria-label={label}
                    aria-selected={active}
                    aria-controls="community-tab-panel"
                    onClick={() => {
                      if (id === "recipes") setCommunityTab("recipes");
                      else if (id === "bartender") {
                        setCommunityTab(
                          BARTENDER_COMMUNITY_TABS.includes(communityTab) ? communityTab : "bartender",
                        );
                      } else if (id === "shop") {
                        setCommunityTab(
                          SHOP_COMMUNITY_TABS.includes(communityTab) ? communityTab : "glass-skins",
                        );
                      } else {
                        setCommunityTab("friends");
                      }
                    }}
                  >
                    <span className="community-section-icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <span className="community-section-copy">
                      <strong>{label}</strong>
                      <small>{blurb}</small>
                    </span>
                  </button>
                );
              })}
            </div>
            {communitySection === "bartender" ? (
              <div className="community-subtabs" role="tablist" aria-label="Bartender sections">
                {(
                  [
                    { id: "bartender", label: "Creator" },
                    { id: "wardrobe", label: "Wardrobe" },
                    { id: "flair", label: "Flair" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`community-tab-${tab.id}`}
                    className={communityTab === tab.id ? "community-subtab active" : "community-subtab"}
                    aria-selected={communityTab === tab.id}
                    aria-controls="community-tab-panel"
                    onClick={() => setCommunityTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            ) : null}
            {communitySection === "shop" ? (
              <div className="community-subtabs" role="tablist" aria-label="Shop sections">
                {(
                  [
                    { id: "glass-skins", label: "Glass skins" },
                    { id: "profile-icons", label: "Profile icons" },
                    { id: "profile-themes", label: "Profile themes" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`community-tab-${tab.id}`}
                    className={communityTab === tab.id ? "community-subtab active" : "community-subtab"}
                    aria-selected={communityTab === tab.id}
                    aria-controls="community-tab-panel"
                    onClick={() => setCommunityTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            ) : null}
            <div
              className="community-tab-panel"
              id="community-tab-panel"
              role="tabpanel"
              aria-labelledby={`community-section-${communitySection}`}
            >
            {communityTab === "recipes" ? (
            <section className="community-top-rated" aria-labelledby="community-top-title">
              <h2 className="community-section-heading" id="community-recipes-title">Community recipes</h2>
              <h2 id="community-top-title">
                {communitySort === "recent"
                  ? "Most recent"
                  : communitySort === "downloaded"
                    ? "Most downloaded"
                    : communitySort === "rising"
                      ? "Top rising"
                      : "Most loved"}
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
                  aria-pressed={communitySort === "rising"}
                  onClick={() => chooseCommunitySort("rising")}
                >
                  Top rising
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
              <form
                className="recipe-search community-search"
                role="search"
                onSubmit={(event) => event.preventDefault()}
              >
                <SearchIcon />
                <input
                  type="search"
                  aria-label="Search drinks or users"
                  placeholder="Search drinks or users"
                  value={communitySearch}
                  onChange={(event) => {
                    setCommunitySearch(event.target.value);
                    setCommunityShown(10);
                  }}
                />
                {communitySearch ? (
                  <button
                    type="button"
                    className="recipe-search-clear"
                    aria-label="Clear the search"
                    onClick={() => setCommunitySearch("")}
                  >
                    <RemoveIcon />
                  </button>
                ) : null}
              </form>
              <p className="community-section-note">
                {communityQuery
                  ? `${communityMatches.length} ${communityMatches.length === 1 ? "drink matches" : "drinks match"} “${communitySearch.trim()}”.`
                  : communitySort === "recent"
                    ? "What the community shared last, newest first."
                    : communitySort === "downloaded"
                      ? "The drinks people kept on their own shelf the most."
                      : communitySort === "rising"
                        ? "New drinks gaining hearts fastest."
                        : "The drinks the community loves most, most hearts first."}
              </p>
              <div className="community-recipes" ref={communityBoardRef}>
                {communityMatches.length === 0 ? (
                  <p className="community-empty">No drink or person matches “{communitySearch.trim()}”.</p>
                ) : null}
                {communityBoard.map((entry, index) => {
                  const liked = likedDrinks.includes(entry.id);
                  const owned = ownsMarketRecipe(entry.id);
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
                        </span>
                        <strong className="community-name">{entry.name}</strong>
                        <span className="community-user">
                          {by} · {downloadsFor(entry)} kept
                        </span>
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
                          className={
                            owned
                              ? "market-buy owned"
                              : canAfford(wallet.points)
                                ? "market-buy"
                                : "market-buy short"
                          }
                          aria-pressed={owned}
                          aria-label={
                            owned
                              ? `${entry.name} is in your recipes`
                              : `Buy ${entry.name} for ${RECIPE_PRICE} points`
                          }
                          title={owned ? "In your recipes" : `Buy for ${RECIPE_PRICE} points`}
                          disabled={owned}
                          onClick={() => openMarket(entry.id)}
                        >
                          {owned ? <CheckIcon /> : <CoinIcon />}
                          <span>{owned ? "Owned" : RECIPE_PRICE}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
                {/* The last row of the board, so it comes into view only at the end
                    of the drinks the board holds now. */}
                {communityMatches.length > communityShown ? (
                  <button type="button" className="community-more" onClick={showMoreCommunityDrinks}>
                    Show more
                  </button>
                ) : null}
              </div>
            </section>
            ) : null}
            {communityTab === "bartender" ? (
              <BartenderCreator
                look={bartenderDraft ?? bartenderLook}
                savedLook={bartenderLook}
                justSaved={bartenderJustSaved}
                bought={wallet.bought}
                onChange={changeBartenderDraft}
                onSave={saveBartenderDraft}
                onOpenFlairShop={() => setCommunityTab("flair")}
                onOpenWardrobeShop={() => setCommunityTab("wardrobe")}
              />
            ) : null}
            {communityTab === "wardrobe" ? (
              <ShopPanel
                kind="outfit"
                wallet={wallet}
                equipped={{ icon: profilePic, theme: profileTheme, glassSkin, bartender: bartenderLook }}
                onBuy={openShopBuy}
                onEquip={equipShopItem}
              />
            ) : null}
            {communityTab === "flair" ? (
              <ShopPanel
                kind="flair"
                wallet={wallet}
                equipped={{ icon: profilePic, theme: profileTheme, glassSkin, bartender: bartenderLook }}
                onBuy={openShopBuy}
                onEquip={equipShopItem}
              />
            ) : null}
            {communityTab === "glass-skins" ? (
              <ShopPanel
                kind="skin"
                wallet={wallet}
                equipped={{ icon: profilePic, theme: profileTheme, glassSkin, bartender: bartenderLook }}
                onBuy={openShopBuy}
                onEquip={equipShopItem}
              />
            ) : null}
            {communityTab === "profile-icons" ? (
              <ShopPanel
                kind="icon"
                wallet={wallet}
                equipped={{ icon: profilePic, theme: profileTheme, glassSkin, bartender: bartenderLook }}
                onBuy={openShopBuy}
                onEquip={equipShopItem}
              />
            ) : null}
            {communityTab === "profile-themes" ? (
              <ShopPanel
                kind="theme"
                wallet={wallet}
                equipped={{ icon: profilePic, theme: profileTheme, glassSkin, bartender: bartenderLook }}
                onBuy={openShopBuy}
                onEquip={equipShopItem}
              />
            ) : null}
            {communityTab === "friends" ? (
              <PeopleDirectory
                people={peopleDirectory}
                query={peopleQuery}
                onQuery={setPeopleQuery}
                friendsCount={cloudAccount ? friendsState.friends.length : guestFriends.length}
                incomingCount={cloudAccount ? friendsState.incoming.length : 0}
                guest={!cloudAccount}
                relationshipOf={relationshipOf}
                onOpenProfile={openCreatorProfile}
                onFriendAction={handleFriendAction}
                onDeclineFriend={declineFriend}
                friendBusy={friendBusy}
                friendError={friendError}
                loading={peopleLoading}
              />
            ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* One screen at a time: the game covers the app, and Community covers the book. */}
      {allDrinksOpen && !communityOpen && !togetherOpen ? (() => {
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
                  No drinks here yet. Make and save a drink in Pour Creation, or add drinks later.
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
                {/* The free drinks and other kept drinks come first. A thin line marks
                    where your removable drinks start, below every one of them. */}
                {sortedFoundRecipes.map((r, index) => {
                    const isFavorite = favoriteDrinkIds.includes(r.id);
                    return (
                      <Fragment key={r.id}>
                      {firstRemovableIndex > 0 && index === firstRemovableIndex ? (
                        <div className="all-drink-split" aria-hidden="true" />
                      ) : null}
                      <div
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
                          {KEPT_RECIPE_IDS.has(r.id) ? (
                            // It comes with Pour, with the open season: nothing to remove.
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
                      </Fragment>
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


      {togetherOpen ? (
        <TogetherGame
          userName={profileName}
          initialCompetitive={initialGame === "competitive"}
          backRef={togetherBackRef}
          onSpeedPour={openSpeedPour}
          isSubscriber={access.unlocked}
          onRequestSubscription={() => openPay("sub")}
          onEarnScore={earnScore}
          onWalletRefresh={() => void refreshWallet()}
          onExit={() => {
            // Leaving the game always lands on the Recipes book, never on a second
            // screen. Replace the game's history entry, so a later back step cannot
            // reopen the game or the screen under it.
            setTogetherOpen(false);
            setCommunityOpen(false);
            setListOpen(false);
            setPinPickerOpen(false);
            setProfileOpen(false);
            cancelBookGather();
            openBook();
            setBookListOpen(false);
            setSelectedMadeDrink(null);
            setOpenedFromCommunity(false);
            setOpenedFromBook(false);
            setOpenedFromBookMenu(false);
            setOwnDrinkId(PLAYGROUND_DRINK);
            setOwnFilter("all");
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
          }}
        />
      ) : null}

      <aside className={sideOpen ? "side open" : "side"} id="side">
        <div className="sidehead">
          <h1>Pour</h1>
        </div>
        <div className="tabs filters" role="group" aria-label="Drink navigation">
          {FILTERS.filter((f) => f.id === "all").map((f) => renderFilter(f, true))}
          {/* Second in the rail: the drink builder, Pour Creation. */}
          <button
            type="button"
            className={customOpen ? "custom-home active" : "custom-home"}
            aria-pressed={customOpen}
            title="Pour Creation"
            aria-label="Pour Creation"
            onClick={() => {
              cancelBookGather();
              setSideOpen(false);
              setListOpen(false);
              setPinPickerOpen(false);
              setTogetherOpen(false);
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
          <button
            type="button"
            className="chip together-tab"
            title="Pour Together"
            aria-label="Pour Together"
            aria-pressed={togetherOpen}
            onClick={() => {
              cancelBookGather();
              setSideOpen(false);
              setListOpen(false);
              setPinPickerOpen(false);
              setTogetherOpen(true);
              closeCommunity();
              setAllDrinksOpen(false);
              setBookListOpen(false);
              setSelectedMadeDrink(null);
              setOpenedFromCommunity(false);
              setOpenedFromBook(false);
              setOpenedFromBookMenu(false);
              pushNav({
                screen: "together",
                filter: activeFilter,
                bookListOpen: false,
                drinkId: activeDrinkId,
                selectedMadeDrink: null,
                openedFromCommunity: false,
                openedFromBook: false,
                openedFromBookMenu: false,
                overlay: null,
              });
            }}
          >
            <span className="category-icon"><CheersIcon size={22} /></span>
            <span className="category-label">Pour Together</span>
          </button>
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
              <p>This removes the shortcut from the left menu. Your saved drink will remain in your drinks, in the Recipes book.</p>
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
              .sort(
                (a, b) =>
                  bookDrinkRank(a) - bookDrinkRank(b) ||
                  Number(isLocked(a, access)) - Number(isLocked(b, access)),
              )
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

      {/* The person button sits at the top right of every menu, so the account is one tap away. */}
      {showingBook || showingCommunity || customOpen || togetherOpen ? (
        <div className="profile-dock">
          <button
            type="button"
            className={profileOpen ? "profile-button profile-button-corner active" : "profile-button profile-button-corner"}
            onClick={() => {
              if (profileOpen) {
                closeProfilePanel();
              } else {
                setProfileOpen(true);
                pushNav({ overlay: { kind: "profile" } });
              }
            }}
            aria-expanded={profileOpen}
            aria-controls="profile-panel"
            aria-label={profileOpen ? "Minimise your profile" : "Open your profile"}
            title={profileOpen ? "Minimise your profile" : "Your profile"}
            data-flair={bartenderLook.flair}
          >
            <ProfileIcon id={profilePic} size={30} className="profile-button-pic" bartender={bartenderLook} />
          </button>
          {profileOpen ? (
            <div className={`profile-page profile-theme-${profileTheme} profile-flair-${bartenderLook.flair}`} data-profile-theme={profileTheme} data-flair={bartenderLook.flair} id="profile-panel" role="region" aria-labelledby="profile-title" ref={profilePageRef}>
              <header className="profile-head">
                <div className="profile-avatar" aria-hidden="true"><ProfileIcon id={profilePic} size={62} bartender={bartenderLook} /></div>
                <div className="profile-head-copy">
                  <p>Your profile</p>
                  <h2 id="profile-title">{profileName}</h2>
                  <span>
                    {cloudAccount
                      ? `@${cloudAccount.handle} · signed in`
                      : access.unlocked
                        ? "Pour Club member"
                        : "Free guest · pours and saves in this browser"}
                  </span>
                </div>
              </header>

              <section className="profile-section" aria-labelledby="profile-bartender-title">
                <h3 id="profile-bartender-title">Your bartender</h3>
                <div className="profile-bartender-row">
                  <button
                    type="button"
                    className={profilePic === "bartender" ? "profile-bartender-use picked" : "profile-bartender-use"}
                    aria-label="Use your bartender as your profile picture"
                    aria-pressed={profilePic === "bartender"}
                    title="Use your bartender"
                    onClick={() => applyIcon("bartender")}
                  >
                    <BartenderAvatar look={bartenderLook} size={92} />
                  </button>
                  <div className="profile-bartender-copy">
                    <p>
                      {profilePic === "bartender"
                        ? "Your bartender is your profile picture."
                        : "Your bartender is ready when you want it back."}
                    </p>
                    <p className="profile-bartender-flair">
                      Clothing: <strong>{outfitById(bartenderLook.outfit).name}</strong> · Flair:{" "}
                      <strong>{flairById(bartenderLook.flair).name}</strong>
                    </p>
                    <div className="profile-bartender-actions">
                      <button
                        type="button"
                        className="profile-shop-link"
                        onClick={() => openCommunityTab("bartender")}
                      >
                        Customise bartender
                      </button>
                      <button
                        type="button"
                        className="profile-shop-link"
                        onClick={() => openCommunityTab("flair")}
                      >
                        Browse flair
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              <section className="profile-section" aria-labelledby="profile-pic-title">
                <h3 id="profile-pic-title">More profile pictures</h3>
                {PROFILE_ICONS.some(
                  (icon) =>
                    icon.id === profilePic ||
                    icon.price === 0 ||
                    ownsLookItem(wallet.bought, "icon", icon.id),
                ) ? (
                <div className="profile-pic-grid">
                  {PROFILE_ICONS.filter(
                    (icon) =>
                      icon.id === profilePic ||
                      icon.price === 0 ||
                      ownsLookItem(wallet.bought, "icon", icon.id),
                  ).map((icon) => {
                    const picked = icon.id === profilePic;
                    return (
                      <button
                        key={icon.id}
                        type="button"
                        className={picked ? "profile-pic-option picked" : "profile-pic-option"}
                        aria-label={icon.name}
                        aria-pressed={picked}
                        title={icon.name}
                        onClick={() => applyIcon(icon.id)}
                      >
                        <ProfileIcon id={icon.id} />
                      </button>
                    );
                  })}
                </div>
                ) : null}
                <button
                  type="button"
                  className="profile-shop-link"
                  onClick={() => openCommunityTab("profile-icons")}
                >
                  Get more profile pictures in the shop
                </button>
              </section>

              <section className="profile-section" aria-labelledby="profile-theme-title">
                <h3 id="profile-theme-title">Profile theme</h3>
                <div className="profile-theme-grid">
                  {PROFILE_THEMES.map((theme) => {
                    const locked = theme.price > 0 && !ownsLookItem(wallet.bought, "theme", theme.id);
                    const picked = theme.id === profileTheme;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        className={`profile-theme-option profile-theme-${theme.id}${picked ? " picked" : ""}${locked ? " locked" : ""}`}
                        aria-label={
                          locked
                            ? `${theme.name} theme, ${theme.price} points in the shop`
                            : `${theme.name} theme`
                        }
                        aria-pressed={picked}
                        title={locked ? `${theme.name} · ${theme.price} points in the shop` : theme.name}
                        onClick={() => {
                          if (locked) {
                            const item = findShopItem(shopItemId("theme", theme.id));
                            if (item) openShopBuy(item);
                          } else {
                            applyTheme(theme.id);
                          }
                        }}
                      >
                        <i className="profile-theme-swatch" aria-hidden="true" />
                        <span>{theme.name}</span>
                        {locked ? <small>{theme.price} pts</small> : picked ? <small>In use</small> : null}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  className="profile-shop-link"
                  onClick={() => openCommunityTab("profile-themes")}
                >
                  Browse profile themes
                </button>
              </section>

              <section className="profile-section" aria-labelledby="profile-skin-title">
                <h3 id="profile-skin-title">Glass skin</h3>
                <div className="profile-skin-grid">
                  {GLASS_SKINS.map((skin) => {
                    const locked = skin.price > 0 && !ownsLookItem(wallet.bought, "skin", skin.id);
                    const picked = skin.id === glassSkin;
                    return (
                      <button
                        key={skin.id}
                        type="button"
                        className={`profile-skin-option${picked ? " picked" : ""}${locked ? " locked" : ""}`}
                        aria-label={
                          locked
                            ? `${skin.name} glass skin, ${skin.price} points in the shop`
                            : `${skin.name} glass skin`
                        }
                        aria-pressed={picked}
                        title={locked ? `${skin.name} · ${skin.price} points in the shop` : skin.name}
                        onClick={() => {
                          if (locked) {
                            const item = findShopItem(shopItemId("skin", skin.id));
                            if (item) openShopBuy(item);
                          } else {
                            applyGlassSkin(skin.id);
                          }
                        }}
                      >
                        <i className={`skin-swatch skin-swatch-${skin.id}`} data-skin={skin.id} aria-hidden="true" />
                        <span>{skin.name}</span>
                        {locked ? <small>{skin.price} pts</small> : picked ? <small>In use</small> : null}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  className="profile-shop-link"
                  onClick={() => openCommunityTab("glass-skins")}
                >
                  Browse glass skins
                </button>
              </section>

              <section className="profile-section" aria-labelledby="profile-bio-title">
                <h3 id="profile-bio-title">About you</h3>
                <label className="profile-bio-label" htmlFor="profile-bio">
                  Profile bio
                </label>
                <textarea
                  id="profile-bio"
                  className="profile-bio-input"
                  rows={2}
                  maxLength={PROFILE_BIO_MAX}
                  placeholder="Say a little about your bar."
                  value={profileBio}
                  onChange={(event) => applyBio(event.target.value)}
                  onBlur={saveBioToCloud}
                />
                <small className="profile-bio-count">
                  {profileBio.length}/{PROFILE_BIO_MAX}
                </small>
              </section>

              <section
                className="profile-section profile-people-section"
                aria-labelledby="profile-friends-title"
              >
                <h3 id="profile-friends-title">Friends</h3>
                <p className="profile-friends-note">
                  {friendsCount === 0
                    ? "No friends yet. Find people in the shop and send a request."
                    : `${friendsCount} ${friendsCount === 1 ? "friend" : "friends"}${incomingCount > 0 ? ` · ${incomingCount} waiting for an answer` : ""}.`}
                </p>
                <button
                  type="button"
                  className="profile-shop-link"
                  onClick={() => openCommunityTab("friends")}
                >
                  Open Friends
                </button>
              </section>

              {cloudAccount ? (
                <button
                  type="button"
                  className="profile-signout"
                  onClick={() => {
                    void signOut().finally(() => window.location.reload());
                  }}
                >
                  <LogOut size={16} aria-hidden="true" />
                  Sign out
                </button>
              ) : null}

              <section className="profile-section" aria-labelledby="profile-earnings-title">
                <h3 id="profile-earnings-title">Earnings</h3>
                <div className="profile-wallet">
                  <span className="profile-wallet-coin" aria-hidden="true">
                    <CoinIcon size={22} />
                  </span>
                  <span className="profile-wallet-copy">
                    <strong>{wallet.points}</strong>
                    <small>points in your wallet</small>
                  </span>
                </div>
                <dl className="profile-earnings-list">
                  <div>
                    <dt>From games</dt>
                    <dd>{wallet.fromGames}</dd>
                  </div>
                  <div>
                    <dt>From recipe sales</dt>
                    <dd>{wallet.fromSales}</dd>
                  </div>
                </dl>
                <p className="profile-earnings-note">
                  Spend points on community recipes. Every purchase pays its maker.
                </p>
              </section>

              <section className="profile-section" aria-labelledby="profile-stats-title">
                <h3 id="profile-stats-title">Pour stats</h3>
                <dl className="profile-stats">
                  <div>
                    <dt className="profile-stats-served" aria-label="Drinks served"><GlassIcon glass="rocks" size={16} /></dt>
                    <dd>{servedCount}</dd>
                  </div>
                  <div>
                    <dt className="profile-stats-likes" aria-label="Likes on your recipes"><HeartIcon filled /></dt>
                    <dd>{receivedLikes}</dd>
                  </div>
                </dl>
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
        </div>
      ) : null}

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
      {communityOpen || allDrinksOpen || togetherOpen ? null : customOpen ? (
        // No book button: the playground is the home screen, so it has nothing to
        // browse back from. Leaving it is what the side rail's drink icons are for.
        <div className="custom-inline">
        <CustomDrinkLab
          key="custom-drink"
          onSavePersonal={savePersonalDrink}
          onShareCommunity={shareCustomDrink}
          saveCategories={[
            ...FILTERS.filter((option) => SAVE_BASE_CATEGORY_IDS.has(option.id)).map((option) => ({ id: option.id, label: option.label })),
            ...customCategories.map((category) => ({ id: category.id, label: category.label, custom: true })),
          ]}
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
            onRemove={selectedPersonalDrink ? removeOpenMadeDrink : undefined}
            liked={likedDrinks.includes(selectedMadeDrink?.id ?? customRecipe.id)}
            onToggleLike={() => toggleLikedDrink(selectedMadeDrink?.id ?? customRecipe.id)}
            onOpenCreator={openCreatorProfile}
          />
        ) : isLocked(recipe, access) ? (
          // Community recipes are free. Seasonal and other paid recipes ask for Pour Plus.
          <Locked recipe={recipe} onPay={openPay} onOpen={() => keepFreeDrink(recipe.id)} />
        ) : (
          <Maker
            key={recipe.id}
            recipe={recipe}
            oz={oz}
            onToggleOz={() => setOz(!oz)}
            liked={likedDrinks.includes(recipe.id)}
            onToggleLike={() => toggleLikedDrink(recipe.id)}
            onOpenCreator={openCreatorProfile}
          />
        )}
      </div>
        </>
      )}

      {/* Speed Pour is a full-screen layer over the app, so its own dark theme
          and full-height bar layout stay untouched by the app's frame. */}
      {speedPourOpen && typeof document !== "undefined"
        ? createPortal(
            <div className="speed-pour-layer">
              <SpeedPour onExit={exitSpeedPour} backRef={speedPourBackRef} onEarnScore={earnScore} />
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
