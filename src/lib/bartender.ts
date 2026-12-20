// The custom bartender that replaces the old people profile icons.
// A look is a small set of named parts and slider colors. The same look draws
// the avatar in the bartender creator, on the profile and on public profile cards.

export const FACE_IDS = [
  "oval",
  "round",
  "square",
  "heart",
  "long",
  "diamond",
  "soft",
  "taper",
  "peach",
  "sculpt",
] as const;
export const MALE_HAIR_STYLE_IDS = [
  "classic-sweep",
  "messy-waves",
  "curly-top",
  "textured-crop",
  "quiff",
  "side-part",
  "crew-cut",
  "fade",
  "pompadour",
  "spiky-hair",
  "curtain-fringe",
  "man-bun",
  "long-flow",
  "undercut",
  "taper-fade",
  "wavy-fringe",
] as const;
export const FEMALE_HAIR_STYLE_IDS = [
  "long-waves",
  "curly-cascade",
  "sleek-straight",
  "messy-bun",
  "high-ponytail",
  "half-up-bun",
  "braided-crown",
  "beach-waves",
  "side-braid",
  "double-buns",
  "curtain-bangs",
  "layered-cut",
  "short-bob",
  "pixie-cut",
  "elegant-updo",
  "high-bun",
] as const;
export const HAIR_STYLE_IDS = [...MALE_HAIR_STYLE_IDS, ...FEMALE_HAIR_STYLE_IDS] as const;
export const EYE_STYLE_IDS = [
  "soft",
  "bright",
  "happy",
  "content",
  "wink",
  "sleepy",
  "sharp",
  "wide",
  "side",
  "sparkle",
  "lash",
  "star",
  "cat",
  "gentle",
  "almond",
  "siren",
  "doe",
  "hooded",
] as const;
export const EXPRESSION_IDS = [
  "smile",
  "grin",
  "laugh",
  "smirk",
  "shy",
  "playful",
  "surprised",
  "sad",
  "serious",
  "angry",
  "sleepy",
] as const;
export const GLASSES_IDS = [
  "none",
  "round",
  "square",
  "oval",
  "cateye",
  "aviator",
  "browline",
  "half-rim",
  "rectangular",
  "heart",
  "star",
  "monocle",
  "rimless",
  "tiny",
] as const;
export const FACIAL_HAIR_IDS = [
  "none",
  "stubble",
  "sideburns",
  "moustache",
  "handlebar",
  "pencil",
  "walrus",
  "goatee",
  "circle",
  "van-dyke",
  "soul-patch",
  "chin-strap",
  "mutton-chops",
  "full",
  "long-beard",
] as const;
export const PRESENTATION_IDS = ["male", "female"] as const;
export const OUTFIT_IDS = ["tuxedo", "vest", "tee", "hoodie", "denim", "apron", "velvet"] as const;
export const FLAIR_IDS = [
  "none",
  "crown",
  "shades",
  "party",
  "flowers",
  "earrings",
  "halo",
  "headset", "squid", "pirate", "cherries", "western",
] as const;

export type FaceShapeId = (typeof FACE_IDS)[number];
export type HairStyleId = (typeof HAIR_STYLE_IDS)[number];
export type EyeStyleId = (typeof EYE_STYLE_IDS)[number];
export type ExpressionId = (typeof EXPRESSION_IDS)[number];
export type GlassesId = (typeof GLASSES_IDS)[number];
export type FacialHairId = (typeof FACIAL_HAIR_IDS)[number];
export type PresentationId = (typeof PRESENTATION_IDS)[number];
export type OutfitId = (typeof OUTFIT_IDS)[number];
export type FlairId = (typeof FLAIR_IDS)[number];

export const TONE_MIN = 0;
export const TONE_MAX = 100;

/** Color slider gradients. Each stop is one color on the slider track. */
export const SKIN_GRADIENT = [
  "#fbe3d0",
  "#f6d3b3",
  "#efc19a",
  "#e3a67c",
  "#cf8a5f",
  "#b36f48",
  "#905437",
  "#6f3e28",
  "#52301e",
  "#3a2116",
] as const;

export const HAIR_GRADIENT = [
  "#15100e",
  "#2a1a15",
  "#44281c",
  "#5a3421",
  "#6e4128",
  "#8a4a2c",
  "#a84f33",
  "#c4673a",
  "#d98545",
  "#e3b55f",
  "#efd08a",
  "#e8dcc6",
  "#c9ced6",
  "#9aa3ae",
  "#3d8f8a",
  "#3f6fc4",
  "#6f57c9",
  "#b05aa8",
] as const;

export const EYE_GRADIENT = [
  "#2a1b14",
  "#4a2d1e",
  "#6e4127",
  "#96622f",
  "#b8843d",
  "#a08a4a",
  "#7e8f45",
  "#4d8a52",
  "#2f8f6a",
  "#3f9bb5",
  "#4b86cf",
  "#3b60a8",
  "#6b7890",
  "#8a6fb8",
] as const;

export const BACKDROP_GRADIENT = [
  "#98d4fa",
  "#c7e8f0",
  "#d3f0df",
  "#e8f3c8",
  "#ffe7a8",
  "#ffdcc2",
  "#ffd3df",
  "#f5c9e9",
  "#e1d8ff",
  "#d0d0ff",
  "#c5dcff",
] as const;

export const BARTENDER_FACES: { id: FaceShapeId; name: string }[] = [
  { id: "oval", name: "Oval" },
  { id: "taper", name: "Tapered" },
  { id: "peach", name: "Peach" },
  { id: "sculpt", name: "Sculpted" },
  { id: "round", name: "Round" },
  { id: "square", name: "Square" },
  { id: "heart", name: "Heart" },
  { id: "long", name: "Long" },
  { id: "diamond", name: "Diamond" },
  { id: "soft", name: "Soft" },
];

export type BartenderHairStyle = {
  id: HairStyleId;
  name: string;
  presentation: PresentationId;
};

const HAIR_NAMES: Record<HairStyleId, string> = {
  "classic-sweep": "Classic Sweep",
  "messy-waves": "Messy Waves",
  "curly-top": "Curly Top",
  "textured-crop": "Textured Crop",
  quiff: "Quiff",
  "side-part": "Side Part",
  "crew-cut": "Crew Cut",
  fade: "Fade",
  pompadour: "Pompadour",
  "spiky-hair": "Spiky Hair",
  "curtain-fringe": "Curtain Fringe",
  "man-bun": "Man Bun",
  "long-flow": "Long Flow",
  undercut: "Undercut",
  "taper-fade": "Taper Fade",
  "wavy-fringe": "Wavy Fringe",
  "long-waves": "Long Waves",
  "curly-cascade": "Curly Cascade",
  "sleek-straight": "Sleek Straight",
  "messy-bun": "Messy Bun",
  "high-ponytail": "High Ponytail",
  "half-up-bun": "Half Up Bun",
  "braided-crown": "Braided Crown",
  "beach-waves": "Beach Waves",
  "side-braid": "Side Braid",
  "double-buns": "Double Buns",
  "curtain-bangs": "Curtain Bangs",
  "layered-cut": "Layered Cut",
  "short-bob": "Short Bob",
  "pixie-cut": "Pixie Cut",
  "elegant-updo": "Elegant Updo",
  "high-bun": "High Bun",
};

// Only these 32 cuts can be selected. Retired IDs are accepted on import.
const LEGACY_CUTS: Record<PresentationId, Record<string, HairStyleId>> = {
  male: {
    short: "classic-sweep",
    buzz: "crew-cut",
    swept: "classic-sweep",
    textured: "textured-crop",
    slick: "undercut",
    spiky: "spiky-hair",
    "wavy-short": "wavy-fringe",
    mohawk: "quiff",
    dreadlocks: "long-flow",
    pomade: "pompadour",
    tousled: "messy-waves",
    flow: "curtain-fringe",
    "classic-side-part": "classic-sweep",
    "side-sweep": "classic-sweep",
    "short-spiky": "spiky-hair",
    "medium-wavy": "wavy-fringe",
    "buzz-cut": "crew-cut",
    afro: "curly-top",
  },
  female: {
    long: "sleek-straight",
    waves: "long-waves",
    curls: "curly-cascade",
    bob: "short-bob",
    pixie: "pixie-cut",
    ponytail: "high-ponytail",
    bun: "high-bun",
    "low-bun": "elegant-updo",
    braids: "braided-crown",
    afro: "curly-cascade",
    "twin-braids": "side-braid",
    fringe: "curtain-bangs",
    lob: "layered-cut",
    chignon: "elegant-updo",
    "blonde-waves": "beach-waves",
    "double-braids": "side-braid",
    "voluminous-curls": "curly-cascade",
    "dark-curls": "curly-cascade",
    "natural-afro": "curly-cascade",
    "space-buns": "double-buns",
    "half-up-waves": "half-up-bun",
    "top-knot": "high-bun",
    "shaggy-layers": "layered-cut",
    "blonde-bob": "short-bob",
    "auburn-pixie": "pixie-cut",
  },
};
const RETIRED_TONES: Record<string, number> = {
  "side-sweep": 36,
  "blonde-bob": 60,
  "auburn-pixie": 33,
  "double-braids": 53,
  "space-buns": 28,
  "half-up-waves": 22,
  "shaggy-layers": 17,
};

export const BARTENDER_HAIR_STYLES: BartenderHairStyle[] = HAIR_STYLE_IDS.map((id) => ({
  id,
  name: HAIR_NAMES[id],
  presentation: MALE_HAIR_STYLE_IDS.some((style) => style === id) ? "male" : "female",
}));

export const HAIR_STYLE_IDS_BY_PRESENTATION: Record<PresentationId, readonly HairStyleId[]> = {
  male: MALE_HAIR_STYLE_IDS,
  female: FEMALE_HAIR_STYLE_IDS,
};

/** The hair choices shown for a male or female bartender. */
export function hairStylesFor(presentation: PresentationId): BartenderHairStyle[] {
  return BARTENDER_HAIR_STYLES.filter((style) => style.presentation === presentation);
}

/** Slider positions that display the unmodified palette of each portrait. */
const ORIGINAL_TONES: Record<HairStyleId, number> = {
  "classic-sweep": 11,
  "messy-waves": 6,
  "curly-top": 6,
  "textured-crop": 13,
  quiff: 11,
  "side-part": 10,
  "crew-cut": 5,
  fade: 2,
  pompadour: 11,
  "spiky-hair": 5,
  "curtain-fringe": 11,
  "man-bun": 4,
  "long-flow": 11,
  undercut: 9,
  "taper-fade": 6,
  "wavy-fringe": 3,
  "long-waves": 11,
  "curly-cascade": 3,
  "sleek-straight": 3,
  "messy-bun": 13,
  "high-ponytail": 10,
  "half-up-bun": 10,
  "braided-crown": 12,
  "beach-waves": 54,
  "side-braid": 12,
  "double-buns": 14,
  "curtain-bangs": 11,
  "layered-cut": 11,
  "short-bob": 10,
  "pixie-cut": 9,
  "elegant-updo": 11,
  "high-bun": 5,
};
export function originalHairTone(hair: HairStyleId) {
  return ORIGINAL_TONES[hair];
}
export function defaultHairFor(presentation: PresentationId): HairStyleId {
  return HAIR_STYLE_IDS_BY_PRESENTATION[presentation][0]!;
}

export const BARTENDER_EYE_STYLES: { id: EyeStyleId; name: string }[] = [
  { id: "soft", name: "Soft" },
  { id: "almond", name: "Almond" },
  { id: "siren", name: "Winged" },
  { id: "doe", name: "Doe" },
  { id: "hooded", name: "Hooded" },
  { id: "bright", name: "Bright" },
  { id: "happy", name: "Smiling" },
  { id: "content", name: "Content" },
  { id: "wink", name: "Wink" },
  { id: "sleepy", name: "Sleepy" },
  { id: "sharp", name: "Sharp" },
  { id: "wide", name: "Wide awake" },
  { id: "side", name: "Side glance" },
  { id: "sparkle", name: "Sparkle" },
  { id: "lash", name: "Lashes" },
  { id: "star", name: "Star-struck" },
  { id: "cat", name: "Cat-eye" },
  { id: "gentle", name: "Gentle" },
];

export const BARTENDER_EXPRESSIONS: { id: ExpressionId; name: string }[] = [
  { id: "smile", name: "Smile" },
  { id: "grin", name: "Grin" },
  { id: "laugh", name: "Laugh" },
  { id: "smirk", name: "Smirk" },
  { id: "shy", name: "Shy" },
  { id: "playful", name: "Playful" },
  { id: "surprised", name: "Surprised" },
  { id: "sad", name: "Sad" },
  { id: "serious", name: "Serious" },
  { id: "angry", name: "Angry" },
  { id: "sleepy", name: "Sleepy" },
];

export const BARTENDER_GLASSES: { id: GlassesId; name: string }[] = [
  { id: "none", name: "No glasses" },
  { id: "round", name: "Round frames" },
  { id: "square", name: "Square frames" },
  { id: "oval", name: "Oval frames" },
  { id: "cateye", name: "Cat-eye frames" },
  { id: "aviator", name: "Aviators" },
  { id: "browline", name: "Browline" },
  { id: "half-rim", name: "Half-rim" },
  { id: "rectangular", name: "Rectangle frames" },
  { id: "heart", name: "Heart frames" },
  { id: "star", name: "Star frames" },
  { id: "monocle", name: "Monocle" },
  { id: "rimless", name: "Rimless" },
  { id: "tiny", name: "Tiny frames" },
];

export const BARTENDER_FACIAL_HAIR: { id: FacialHairId; name: string }[] = [
  { id: "none", name: "Clean shaven" },
  { id: "stubble", name: "Stubble" },
  { id: "sideburns", name: "Sideburns" },
  { id: "moustache", name: "Moustache" },
  { id: "handlebar", name: "Handlebar" },
  { id: "pencil", name: "Pencil moustache" },
  { id: "walrus", name: "Walrus" },
  { id: "goatee", name: "Goatee" },
  { id: "circle", name: "Circle beard" },
  { id: "van-dyke", name: "Van Dyke" },
  { id: "soul-patch", name: "Soul patch" },
  { id: "chin-strap", name: "Chin strap" },
  { id: "mutton-chops", name: "Mutton chops" },
  { id: "full", name: "Full beard" },
  { id: "long-beard", name: "Long beard" },
];

export function defaultOutfitFor(presentation: PresentationId): OutfitId {
  return presentation === "female" ? "vest" : "tuxedo";
}

export const BARTENDER_PRESENTATIONS: {
  id: PresentationId;
  name: string;
  defaultOutfit: OutfitId;
}[] = [
  { id: "male", name: "Male", defaultOutfit: defaultOutfitFor("male") },
  { id: "female", name: "Female", defaultOutfit: defaultOutfitFor("female") },
];

export type BartenderOutfit = {
  id: OutfitId;
  name: string;
  price: number;
  blurb: string;
  accent: string;
  glow: string;
  kind: "tuxedo" | "vest" | "tee" | "hoodie" | "denim" | "apron";
  main: string;
  inner: string;
  trim: string;
  accentColor: string;
};

/** Standard Tuxedo and Vest Uniform are free. The rest are shop clothing. */
export const BARTENDER_OUTFITS: BartenderOutfit[] = [
  {
    id: "tuxedo",
    name: "Standard Tuxedo",
    price: 0,
    blurb: "The classic black tuxedo for a sharp bar look.",
    accent: "#2a2d38",
    glow: "rgba(42, 45, 56, 0.25)",
    kind: "tuxedo",
    main: "#1b1e27",
    inner: "#ffffff",
    trim: "#0f1016",
    accentColor: "#12131a",
  },
  {
    id: "vest",
    name: "Vest Uniform",
    price: 0,
    blurb: "A white shirt with a fitted black vest uniform.",
    accent: "#3a3d47",
    glow: "rgba(58, 61, 71, 0.22)",
    kind: "vest",
    main: "#1c1e25",
    inner: "#ffffff",
    trim: "#15161d",
    accentColor: "#f4c14f",
  },
  {
    id: "tee",
    name: "Casual Tee",
    price: 60,
    blurb: "A soft pastel tee for easy days off.",
    accent: "#ffe08a",
    glow: "rgba(255, 224, 138, 0.32)",
    kind: "tee",
    main: "#ffe08a",
    inner: "#fff4d0",
    trim: "#d9b458",
    accentColor: "#ffffff",
  },
  {
    id: "hoodie",
    name: "Cozy Hoodie",
    price: 80,
    blurb: "A comfy pastel hoodie with a roomy hood and drawstrings.",
    accent: "#f6bfd0",
    glow: "rgba(246, 191, 208, 0.32)",
    kind: "hoodie",
    main: "#f6bfd0",
    inner: "#f0a9bf",
    trim: "#d98ca4",
    accentColor: "#ffffff",
  },
  {
    id: "denim",
    name: "Denim Jacket",
    price: 100,
    blurb: "A cool denim jacket over a dark tee.",
    accent: "#8fb8e8",
    glow: "rgba(143, 184, 232, 0.32)",
    kind: "denim",
    main: "#8fb8e8",
    inner: "#23252d",
    trim: "#6d9bd1",
    accentColor: "#ffe6a6",
  },
  {
    id: "apron",
    name: "Bar Apron",
    price: 100,
    blurb: "A canvas apron over a bar shirt, ready for a shift.",
    accent: "#f1dfbd",
    glow: "rgba(241, 223, 189, 0.32)",
    kind: "apron",
    main: "#2f3e55",
    inner: "#f1dfbd",
    trim: "#d7b98b",
    accentColor: "#f4c14f",
  },
  {
    id: "velvet",
    name: "Velvet Tuxedo",
    price: 140,
    blurb: "A deep burgundy tuxedo with a gold bow tie.",
    accent: "#7a3550",
    glow: "rgba(122, 53, 80, 0.35)",
    kind: "tuxedo",
    main: "#6d2e46",
    inner: "#fff5ea",
    trim: "#2b1420",
    accentColor: "#f4b62f",
  },
];

const LEGACY_OUTFIT_MAP: Record<string, OutfitId> = {
  bowtie: "tuxedo",
  midnight: "tuxedo",
  emerald: "vest",
  sunset: "vest",
  coral: "vest",
};

const LEGACY_SKIN_TONE: Record<string, number> = {
  light: 8,
  warm: 34,
  olive: 50,
  tan: 66,
  deep: 84,
};

const LEGACY_HAIR_TONE: Record<string, number> = {
  ink: 2,
  chestnut: 20,
  auburn: 36,
  blonde: 58,
  silver: 77,
  teal: 84,
};

const LEGACY_EYE_TONE: Record<string, number> = {
  dark: 4,
  brown: 14,
  green: 40,
  blue: 66,
};

const LEGACY_BACKDROP_TONE: Record<string, number> = {
  sky: 0,
  mint: 20,
  lemon: 40,
  peach: 50,
  blush: 60,
  lilac: 80,
};

const LEGACY_EYE_STYLE_MAP: Record<string, EyeStyleId> = {
  round: "bright",
};

export type BartenderFlair = {
  id: FlairId;
  name: string;
  price: number;
  blurb: string;
  accent: string;
  glow: string;
};

/** Free choices and shop flair. Paid entries become flair items in the shop. */
export const BARTENDER_FLAIR: BartenderFlair[] = [
  {
    id: "none",
    name: "No flair",
    price: 0,
    blurb: "Keep it clean and classic.",
    accent: "#b7c7d6",
    glow: "rgba(183, 199, 214, 0.2)",
  },
  {
    id: "headset",
    name: "Kitty Beats",
    price: 120,
    blurb: "Neon cat ears with cushioned DJ headphones.",
    accent: "#fc91da",
    glow: "#fc91da45",
  },
  {
    id: "squid",
    name: "Captain Squish",
    price: 90,
    blurb: "A tiny, eight-armed bar manager.",
    accent: "#ff9485",
    glow: "#ff948545",
  },
  {
    id: "pirate",
    name: "Black Pearl",
    price: 160,
    blurb: "A gold-trimmed pirate hat with a skull badge.",
    accent: "#ffca61",
    glow: "#ffca6145",
  },
  {
    id: "cherries",
    name: "Cherry Clips",
    price: 40,
    blurb: "A pair of ruby cherries pinned into your hair.",
    accent: "#ff768a",
    glow: "#ff768a45",
  },
  {
    id: "western",
    name: "Rodeo Star",
    price: 110,
    blurb: "A caramel cowboy hat with a turquoise star.",
    accent: "#f4af60",
    glow: "#f4af6045",
  },
  {
    id: "crown",
    name: "Gold Crown",
    price: 80,
    blurb: "A bright gold crown for your bartender and profile.",
    accent: "#f4b62f",
    glow: "rgba(244, 182, 47, 0.35)",
  },
  {
    id: "shades",
    name: "Star Shades",
    price: 100,
    blurb: "Gold-rimmed shades that add instant bar style.",
    accent: "#ffe08a",
    glow: "rgba(255, 224, 138, 0.35)",
  },
  {
    id: "party",
    name: "Party Hat",
    price: 100,
    blurb: "A striped party hat for celebration nights.",
    accent: "#ff6b8a",
    glow: "rgba(255, 107, 138, 0.32)",
  },
  {
    id: "earrings",
    name: "Gold Hoops",
    price: 90,
    blurb: "Shiny gold hoops that catch the bar light.",
    accent: "#f4c14f",
    glow: "rgba(244, 193, 79, 0.3)",
  },
  {
    id: "flowers",
    name: "Flower Crown",
    price: 120,
    blurb: "A fresh flower crown with a tropical glow.",
    accent: "#7bd47d",
    glow: "rgba(123, 212, 125, 0.32)",
  },
  {
    id: "halo",
    name: "Disco Halo",
    price: 140,
    blurb: "Sparkling lights that follow your bartender and profile.",
    accent: "#b9a7ff",
    glow: "rgba(185, 167, 255, 0.4)",
  },
];

export const STUDIO_DEFAULTS = {
  cheek: 50,
  jaw: 50,
  width: 50,
  height: 50,
  eyeSize: 50,
  eyeGap: 50,
  nose: 0,
  brow: 0,
  lips: 0,
  blush: 65,
  freckles: 0,
} as const;
export type StudioDetails = Partial<Record<keyof typeof STUDIO_DEFAULTS, number>>;
function cleanStudio(raw: Record<string, unknown>): StudioDetails {
  const details: StudioDetails = {};
  for (const key of Object.keys(STUDIO_DEFAULTS) as (keyof StudioDetails)[]) {
    const n = raw[key];
    if (typeof n === "number" && Number.isFinite(n))
      details[key] = Math.max(
        0,
        Math.min(
          key === "freckles" ? 1 : ["brow", "nose", "lips"].includes(key) ? 4 : 100,
          Math.round(n),
        ),
      );
  }
  return details;
}
export type BartenderLook = StudioDetails & {
  presentation: PresentationId;
  face: FaceShapeId;
  skinTone: number;
  backdropTone: number;
  hair: HairStyleId;
  hairTone: number;
  eyes: EyeStyleId;
  eyeTone: number;
  expression: ExpressionId;
  glasses: GlassesId;
  facialHair: FacialHairId;
  outfit: OutfitId;
  flair: FlairId;
};

export const DEFAULT_BARTENDER_LOOK: BartenderLook = {
  presentation: "male",
  face: "oval",
  skinTone: 34,
  backdropTone: 0,
  hair: defaultHairFor("male"),
  hairTone: originalHairTone(defaultHairFor("male")),
  eyes: "soft",
  eyeTone: 8,
  expression: "smile",
  glasses: "none",
  facialHair: "none",
  outfit: "tuxedo",
  flair: "none",
};

export const BARTENDER_LOOK_KEY = "pourBartenderLook";

function includes<T extends string>(values: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (values as readonly string[]).includes(value);
}

function pickField<T extends string>(
  raw: Record<string, unknown>,
  key: string,
  values: readonly T[],
  fallback: T,
): T {
  const value = raw[key];
  return includes(values, value) ? value : fallback;
}

function clampTone(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(TONE_MIN, Math.min(TONE_MAX, Math.round(value)));
}

function pickTone(
  raw: Record<string, unknown>,
  key: string,
  fallback: number,
  legacyKey: string,
  legacyMap: Record<string, number>,
): number {
  const direct = raw[key];
  if (typeof direct === "number" && Number.isFinite(direct)) return clampTone(direct, fallback);
  const legacy = raw[legacyKey];
  if (typeof legacy === "string" && Object.prototype.hasOwnProperty.call(legacyMap, legacy)) {
    return legacyMap[legacy] ?? fallback;
  }
  return fallback;
}

/** Accepts a saved or server look and replaces anything it does not know. */
export function sanitizeBartenderLook(input: unknown): BartenderLook {
  const raw =
    input && typeof input === "object"
      ? (input as Record<string, unknown>)
      : ({} as Record<string, unknown>);
  const rawOutfit = raw["outfit"];
  const legacyOutfit = typeof rawOutfit === "string" ? LEGACY_OUTFIT_MAP[rawOutfit] : undefined;
  const presentation = includes(PRESENTATION_IDS, raw["presentation"])
    ? raw["presentation"]
    : legacyOutfit === "vest"
      ? "female"
      : legacyOutfit === "tuxedo"
        ? "male"
        : DEFAULT_BARTENDER_LOOK.presentation;
  const outfit =
    legacyOutfit ?? pickField(raw, "outfit", OUTFIT_IDS, defaultOutfitFor(presentation));
  const rawHair = raw["hair"];
  const cuts = LEGACY_CUTS[presentation];
  const mappedHair =
    typeof rawHair === "string" && Object.hasOwn(cuts, rawHair) ? cuts[rawHair] : rawHair;
  const hair = includes(HAIR_STYLE_IDS_BY_PRESENTATION[presentation], mappedHair)
    ? mappedHair
    : defaultHairFor(presentation);
  const preset =
    typeof rawHair === "string" &&
    Object.hasOwn(RETIRED_TONES, rawHair) &&
    raw["hairTone"] === RETIRED_TONES[rawHair];
  const rawEyes = raw["eyes"];
  const eyes =
    typeof rawEyes === "string" && rawEyes in LEGACY_EYE_STYLE_MAP
      ? (LEGACY_EYE_STYLE_MAP[rawEyes] ?? DEFAULT_BARTENDER_LOOK.eyes)
      : pickField(raw, "eyes", EYE_STYLE_IDS, DEFAULT_BARTENDER_LOOK.eyes);
  return {
    ...cleanStudio(raw),
    presentation,
    face: pickField(raw, "face", FACE_IDS, DEFAULT_BARTENDER_LOOK.face),
    skinTone: pickTone(raw, "skinTone", DEFAULT_BARTENDER_LOOK.skinTone, "skin", LEGACY_SKIN_TONE),
    backdropTone: pickTone(
      raw,
      "backdropTone",
      DEFAULT_BARTENDER_LOOK.backdropTone,
      "backdrop",
      LEGACY_BACKDROP_TONE,
    ),
    hair,
    hairTone: preset
      ? originalHairTone(hair)
      : pickTone(raw, "hairTone", originalHairTone(hair), "hairColor", LEGACY_HAIR_TONE),
    eyes,
    eyeTone: pickTone(raw, "eyeTone", DEFAULT_BARTENDER_LOOK.eyeTone, "eyeColor", LEGACY_EYE_TONE),
    expression: pickField(raw, "expression", EXPRESSION_IDS, DEFAULT_BARTENDER_LOOK.expression),
    glasses: pickField(raw, "glasses", GLASSES_IDS, DEFAULT_BARTENDER_LOOK.glasses),
    facialHair:
      presentation === "female"
        ? "none"
        : pickField(raw, "facialHair", FACIAL_HAIR_IDS, DEFAULT_BARTENDER_LOOK.facialHair),
    outfit,
    flair: pickField(raw, "flair", FLAIR_IDS, DEFAULT_BARTENDER_LOOK.flair),
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((part) => part + part)
          .join("")
      : clean;
  const value = Number.parseInt(full, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function rgbToHex(red: number, green: number, blue: number): string {
  const channel = (value: number) =>
    Math.max(0, Math.min(255, Math.round(value)))
      .toString(16)
      .padStart(2, "0");
  return `#${channel(red)}${channel(green)}${channel(blue)}`;
}

/** Returns the color at one point on a slider gradient. */
export function gradientColor(stops: readonly string[], tone: number): string {
  const clamped = clampTone(tone, TONE_MIN);
  const last = stops.length - 1;
  if (last <= 0) return (stops[0] ?? "#000000").toLowerCase();
  const scaled = (clamped / TONE_MAX) * last;
  const index = Math.min(last - 1, Math.floor(scaled));
  const fraction = scaled - index;
  const start = hexToRgb(stops[index] ?? "#000000");
  const end = hexToRgb(stops[index + 1] ?? stops[index] ?? "#000000");
  return rgbToHex(
    start[0] + (end[0] - start[0]) * fraction,
    start[1] + (end[1] - start[1]) * fraction,
    start[2] + (end[2] - start[2]) * fraction,
  );
}

/** Returns a CSS linear gradient for a slider track. */
export function gradientCss(stops: readonly string[]): string {
  const last = Math.max(1, stops.length - 1);
  return `linear-gradient(90deg, ${stops
    .map((stop, index) => `${stop} ${Math.round((index / last) * 100)}%`)
    .join(", ")})`;
}

export function skinColorFor(look: Pick<BartenderLook, "skinTone">): string {
  return gradientColor(SKIN_GRADIENT, look.skinTone);
}

export function hairColorFor(look: Pick<BartenderLook, "hairTone">): string {
  return gradientColor(HAIR_GRADIENT, look.hairTone);
}

export function eyeColorFor(look: Pick<BartenderLook, "eyeTone">): string {
  return gradientColor(EYE_GRADIENT, look.eyeTone);
}

export function backdropColorFor(look: Pick<BartenderLook, "backdropTone">): string {
  return gradientColor(BACKDROP_GRADIENT, look.backdropTone);
}

/** True when two looks match on every saved field. */
export function sameBartenderLook(a: BartenderLook, b: BartenderLook): boolean {
  return (
    a.presentation === b.presentation &&
    a.face === b.face &&
    a.skinTone === b.skinTone &&
    a.backdropTone === b.backdropTone &&
    a.hair === b.hair &&
    a.hairTone === b.hairTone &&
    a.eyes === b.eyes &&
    a.eyeTone === b.eyeTone &&
    a.expression === b.expression &&
    a.glasses === b.glasses &&
    a.facialHair === b.facialHair &&
    a.outfit === b.outfit &&
    a.flair === b.flair &&
    (Object.keys(STUDIO_DEFAULTS) as (keyof StudioDetails)[]).every(
      (k) => (a[k] ?? STUDIO_DEFAULTS[k]) === (b[k] ?? STUDIO_DEFAULTS[k]),
    )
  );
}

export function outfitById(id: OutfitId): BartenderOutfit {
  return BARTENDER_OUTFITS.find((outfit) => outfit.id === id) ?? BARTENDER_OUTFITS[0]!;
}

export function flairById(id: FlairId): BartenderFlair {
  return BARTENDER_FLAIR.find((flair) => flair.id === id) ?? BARTENDER_FLAIR[0]!;
}

export function loadBartenderLook(): BartenderLook {
  try {
    if (typeof window === "undefined") return { ...DEFAULT_BARTENDER_LOOK };
    const saved = window.localStorage.getItem(BARTENDER_LOOK_KEY);
    if (saved) return sanitizeBartenderLook(JSON.parse(saved));
  } catch {
    // Storage can be blocked; then the default bartender is used.
  }
  return { ...DEFAULT_BARTENDER_LOOK };
}

export function saveBartenderLook(look: BartenderLook) {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(BARTENDER_LOOK_KEY, JSON.stringify(sanitizeBartenderLook(look)));
    }
  } catch {
    // The look still works for this visit.
  }
}

/** A steady bartender for a maker without a saved look, picked from their handle. */
export function bartenderForHandle(handle: string): BartenderLook {
  let hash = 2166136261;
  for (let index = 0; index < handle.length; index += 1) {
    hash ^= handle.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const pick = <T>(values: readonly T[], shift: number): T => {
    const mixed = (hash ^ (hash >>> shift)) >>> 0;
    return values[mixed % values.length]!;
  };
  const pickToneFrom = (shift: number, low: number, high: number): number => {
    const mixed = (hash ^ (hash >>> shift)) >>> 0;
    return low + (mixed % (high - low + 1));
  };
  const presentation = pick(PRESENTATION_IDS, 19);
  return {
    presentation,
    face: pick(FACE_IDS, 29),
    skinTone: pickToneFrom(3, 8, 88),
    backdropTone: pickToneFrom(21, 0, 100),
    hair: pick(HAIR_STYLE_IDS_BY_PRESENTATION[presentation], 5),
    hairTone: pickToneFrom(7, 0, 100),
    eyes: pick(EYE_STYLE_IDS, 9),
    eyeTone: pickToneFrom(11, 0, 100),
    expression: pick(EXPRESSION_IDS, 23),
    glasses: pick(GLASSES_IDS, 17),
    facialHair: presentation === "female" ? "none" : pick(FACIAL_HAIR_IDS, 13),
    outfit: defaultOutfitFor(presentation),
    flair: "none",
  };
}
