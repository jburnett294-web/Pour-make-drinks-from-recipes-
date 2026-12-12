import type { PlannedDrink } from "./drink-builder";

export type AssistantMode = "any" | "zero-proof" | "cocktail" | "cafe" | "wellness";

export type AssistantCupPreference =
  | "auto"
  | "Cocktail glass"
  | "Coupe glass"
  | "Martini glass"
  | "Flute glass"
  | "Wine glass"
  | "Rocks glass"
  | "Highball glass"
  | "Mug"
  | "Glass jug";

export type AssistantHistoryTurn = {
  role: "user" | "assistant";
  text: string;
  drinkName?: string;
};

export type AssistantDrinkSnapshot = {
  name: string;
  glass: string;
  method: "shake" | "stir";
  pours: Array<{ label: string; amount: number; category: string }>;
};

export type AssistantRequestPayload = {
  message: string;
  mode?: AssistantMode;
  preferredGlass?: AssistantCupPreference;
  history?: AssistantHistoryTurn[];
  currentDrink?: AssistantDrinkSnapshot | null;
};

export type DrinkCharacter = {
  healthy: boolean;
  sweet: boolean;
  boozy: boolean;
};

/** The one answer shape the Mixology Assistant returns and displays. */
export type MixologyAnswer =
  | {
      kind: "question";
      message: string;
      suggestions?: string[];
    }
  | {
      kind: "drink";
      message: string;
      note: string;
      plan: PlannedDrink;
      tastingNotes?: string[];
      character?: DrinkCharacter;
      followUps?: string[];
    };

export const MIXOLOGY_MODES: Array<{
  id: AssistantMode;
  label: string;
  hint: string;
}> = [
  { id: "any", label: "Any drink", hint: "Cocktails, juices, sodas, coffee, smoothies, anything." },
  { id: "zero-proof", label: "Zero-proof", hint: "Strictly alcohol-free mocktails, juices, & sodas." },
  { id: "cocktail", label: "Cocktail", hint: "Classic & craft cocktails balanced to your glass." },
  { id: "cafe", label: "Café & Tea", hint: "Espresso, matcha, cold brew, boba, & cozy lattes." },
  { id: "wellness", label: "Wellness", hint: "Hydrating tonics, green blends, & soothing infusions." },
];

export const CUP_SIZE_OPTIONS: Array<{
  id: AssistantCupPreference;
  short: string;
  ozLabel: string;
}> = [
  { id: "auto", short: "Auto glass", ozLabel: "Matches request" },
  { id: "Cocktail glass", short: "Cocktail", ozLabel: "3.5 oz" },
  { id: "Coupe glass", short: "Coupe", ozLabel: "6 oz" },
  { id: "Martini glass", short: "Martini", ozLabel: "6 oz" },
  { id: "Flute glass", short: "Flute", ozLabel: "6 oz" },
  { id: "Wine glass", short: "Wine", ozLabel: "6 oz" },
  { id: "Rocks glass", short: "Rocks", ozLabel: "8 oz" },
  { id: "Highball glass", short: "Highball", ozLabel: "12 oz" },
  { id: "Mug", short: "Mug", ozLabel: "12 oz" },
  { id: "Glass jug", short: "Glass jug", ozLabel: "196 oz" },
];

export const MIXOLOGY_PROMPTS = [
  "Big jug of apple juice & light pineapple",
  "Iced brown sugar oat shaken espresso",
  "Spicy mango margarita with tajin",
  "Cozy lavender matcha latte",
  "Fizzy berry zero-proof cooler",
] as const;

export const MIXOLOGY_PROMPTS_BY_MODE: Record<AssistantMode, readonly string[]> = {
  any: MIXOLOGY_PROMPTS,
  "zero-proof": [
    "Big jug of apple juice & light pineapple",
    "Strawberry basil sparkling lemonade",
    "Dirty cherry vanilla cola",
    "Virgin piña colada with coconut cream",
  ],
  cocktail: [
    "Smoky mezcal grapefruit paloma",
    "Velvety espresso martini",
    "Cucumber gin spritz in a wine glass",
    "Batch jug of citrus party sangria",
  ],
  cafe: [
    "Iced brown sugar oat shaken espresso",
    "Ceremonial matcha with strawberry cold foam",
    "Honey cinnamon chai mug",
    "Mango green tea refresher with lychee",
  ],
  wellness: [
    "Soothing ginger honey lemon warm mug",
    "Tart cherry magnesium sleepy mocktail",
    "Cucumber mint coconut water hydrator",
    "Big jug of apple ginger wellness juice",
  ],
};

export const UNIVERSAL_TWEAKS = [
  "Make it zero-proof",
  "Less sweet",
  "Make it fizzy",
  "Scale to a glass jug",
] as const;
