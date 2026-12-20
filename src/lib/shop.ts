// The Community shop and the look of a Pour profile.
// Points buy glass skins, custom profile icons and profile themes.
// The server keeps the same item ids and prices in app-site/worker.js.

import { isProfileIconId, PROFILE_ICONS, type ProfileIconId } from "@/components/pour/ProfileIcons";
import {
  BARTENDER_FLAIR,
  BARTENDER_OUTFITS,
  DEFAULT_BARTENDER_LOOK,
  sanitizeBartenderLook,
  type BartenderLook,
} from "./bartender";

const GLASS_SKIN_IDS = ["classic", "gilded", "seafoam", "rose", "tiki", "neon", "obsidian", "lucky", "kraken", "puffer", "lunar", "cherry", "frost"] as const;
const PROFILE_THEME_IDS = ["classic", "sunset", "emerald", "midnight", "rose", "tiki", "island", "skyline", "reef", "aurora", "sakura"] as const;

export type GlassSkinId = (typeof GLASS_SKIN_IDS)[number];
export type ProfileThemeId = (typeof PROFILE_THEME_IDS)[number];
export type ShopKind = "skin" | "icon" | "theme" | "flair" | "outfit";

export type GlassSkin = {
  id: GlassSkinId;
  name: string;
  blurb: string;
  price: number;
  accent: string;
  glow: string;
};

export type ProfileTheme = {
  id: ProfileThemeId;
  name: string;
  blurb: string;
  price: number;
  accent: string;
  glow: string;
};

export type ShopItem = {
  /** The id kept in the wallet's bought list, such as "shop:skin:gilded". */
  id: string;
  kind: ShopKind;
  refId: string;
  name: string;
  blurb: string;
  price: number;
  accent: string;
  glow: string;
};

export const GLASS_SKINS: GlassSkin[] = [
  {
    id: "classic",
    name: "Classic",
    blurb: "The original clear glass for every drink.",
    price: 0,
    accent: "#b7c7d6",
    glow: "rgba(183, 199, 214, 0.2)",
  },
  {
    id: "lucky",
    name: "Lucky Cat",
    price: 60,
    blurb: "Blushing cheeks, velvet ears and a tiny golden bell.",
    accent: "#ff9fba",
    glow: "#ff9fba45",
  },
  {
    id: "kraken",
    name: "Kraken Punch",
    price: 140,
    blurb: "A mischievous octopus wrapped around your drink.",
    accent: "#bb91ff",
    glow: "#bb91ff45",
  },
  {
    id: "puffer",
    name: "Puffer Pop",
    price: 100,
    blurb: "Golden fins and a very surprised little fish.",
    accent: "#ffb951",
    glow: "#ffb95145",
  },
  {
    id: "lunar",
    name: "Moonlit Fizz",
    price: 180,
    blurb: "A gold crescent in a sky full of stars.",
    accent: "#8eaaff",
    glow: "#8eaaff45",
  },
  {
    id: "cherry",
    name: "Cherry Bomb",
    price: 50,
    blurb: "Twin cherries with a retro checkered rim.",
    accent: "#ff687e",
    glow: "#ff687e45",
  },
  {
    id: "frost",
    name: "Polar Splash",
    price: 90,
    blurb: "A penguin in a cozy red scarf. Best served cold.",
    accent: "#66daff",
    glow: "#66daff45",
  },
  {
    id: "gilded",
    name: "Gilded Rim",
    blurb: "Warm gold lines for a top-shelf pour.",
    price: 120,
    accent: "#e8b64c",
    glow: "rgba(232, 182, 76, 0.28)",
  },
  {
    id: "seafoam",
    name: "Seafoam",
    blurb: "Cool mint glass with a coastal glow.",
    price: 100,
    accent: "#56d6b5",
    glow: "rgba(86, 214, 181, 0.25)",
  },
  {
    id: "rose",
    name: "Rosé Hour",
    blurb: "Soft pink glass for easy evenings.",
    price: 140,
    accent: "#ef8fa8",
    glow: "rgba(239, 143, 168, 0.26)",
  },
  {
    id: "tiki",
    name: "Tiki Carve",
    blurb: "Toasted amber lines for tropical drinks.",
    price: 160,
    accent: "#d79548",
    glow: "rgba(215, 149, 72, 0.28)",
  },
  {
    id: "neon",
    name: "Neon Bar",
    blurb: "Bright cyan glass with a neon glow.",
    price: 180,
    accent: "#7cf5ff",
    glow: "rgba(124, 245, 255, 0.36)",
  },
  {
    id: "obsidian",
    name: "Midnight",
    blurb: "Deep violet glass for late-night pours.",
    price: 200,
    accent: "#b7a8ff",
    glow: "rgba(183, 168, 255, 0.3)",
  },
];

export const PROFILE_THEMES: ProfileTheme[] = [
  {
    id: "classic",
    name: "House Classic",
    blurb: "The clean house look for every profile.",
    price: 0,
    accent: "#8fe0c0",
    glow: "rgba(82, 214, 168, 0.22)",
  },
  {
    id: "island",
    name: "Palm Paradise",
    price: 80,
    blurb: "A coral sunset and a quiet stretch of turquoise sea.",
    accent: "#ffae81",
    glow: "#ffae8145",
  },
  {
    id: "skyline",
    name: "Neon Heights",
    price: 150,
    blurb: "A city skyline reflected in the river after dark.",
    accent: "#ac9aff",
    glow: "#ac9aff45",
  },
  {
    id: "reef",
    name: "Coral Cove",
    price: 100,
    blurb: "Glowing coral and a school of tropical fish.",
    accent: "#57e4eb",
    glow: "#57e4eb45",
  },
  {
    id: "aurora",
    name: "Northern Lights",
    price: 180,
    blurb: "Green ribbons of light over snowy peaks.",
    accent: "#69f6c4",
    glow: "#69f6c445",
  },
  {
    id: "sakura",
    name: "Cherry Blossom",
    price: 60,
    blurb: "Falling petals and a distant mountaintop.",
    accent: "#ff95b6",
    glow: "#ff95b645",
  },
  {
    id: "sunset",
    name: "Golden Hour",
    blurb: "Coral and amber for a warm bar glow.",
    price: 120,
    accent: "#ffd28a",
    glow: "rgba(240, 138, 72, 0.3)",
  },
  {
    id: "emerald",
    name: "Emerald Lounge",
    blurb: "Deep green with a fresh, bright edge.",
    price: 120,
    accent: "#8ff0c9",
    glow: "rgba(47, 168, 122, 0.28)",
  },
  {
    id: "midnight",
    name: "Midnight Neon",
    blurb: "Cool blue and violet after-dark colours.",
    price: 160,
    accent: "#9cc8ff",
    glow: "rgba(110, 124, 255, 0.32)",
  },
  {
    id: "rose",
    name: "Rosé Terrace",
    blurb: "Blush pink with a soft, bright shine.",
    price: 140,
    accent: "#ffc2d2",
    glow: "rgba(214, 104, 138, 0.28)",
  },
  {
    id: "tiki",
    name: "Tiki Sunset",
    blurb: "Tropical amber and jade for island nights.",
    price: 180,
    accent: "#ffd27d",
    glow: "rgba(215, 143, 60, 0.3)",
  },
];

const ICON_BLURBS: Record<string, string> = {
  crown: "A gold crown for a bar regular.",
  pineapple: "A bright pineapple with a tropical twist.",
  flamingo: "A pink flamingo for slow afternoons.",
  tiki: "A carved tiki mug with a bold grin.",
  disco: "A mirror-ball icon for party nights.",
  ace: "A lucky card for the high roller.",
};

export const SHOP_ITEMS: ShopItem[] = [
  ...GLASS_SKINS.filter((skin) => skin.price > 0).map((skin) => ({
    id: shopItemId("skin", skin.id),
    kind: "skin" as const,
    refId: skin.id,
    name: skin.name,
    blurb: skin.blurb,
    price: skin.price,
    accent: skin.accent,
    glow: skin.glow,
  })),
  ...PROFILE_ICONS.filter((icon) => icon.price > 0).map((icon) => ({
    id: shopItemId("icon", icon.id),
    kind: "icon" as const,
    refId: icon.id,
    name: icon.name,
    blurb: ICON_BLURBS[icon.id] ?? icon.blurb ?? "A custom icon for your profile.",
    price: icon.price,
    accent: "#f4b62f",
    glow: "rgba(244, 182, 47, 0.28)",
  })),
  ...PROFILE_THEMES.filter((theme) => theme.price > 0).map((theme) => ({
    id: shopItemId("theme", theme.id),
    kind: "theme" as const,
    refId: theme.id,
    name: theme.name,
    blurb: theme.blurb,
    price: theme.price,
    accent: theme.accent,
    glow: theme.glow,
  })),
  ...BARTENDER_FLAIR.filter((flair) => flair.price > 0).map((flair) => ({
    id: shopItemId("flair", flair.id),
    kind: "flair" as const,
    refId: flair.id,
    name: flair.name,
    blurb: flair.blurb,
    price: flair.price,
    accent: flair.accent,
    glow: flair.glow,
  })),
  ...BARTENDER_OUTFITS.filter((outfit) => outfit.price > 0).map((outfit) => ({
    id: shopItemId("outfit", outfit.id),
    kind: "outfit" as const,
    refId: outfit.id,
    name: outfit.name,
    blurb: outfit.blurb,
    price: outfit.price,
    accent: outfit.accent,
    glow: outfit.glow,
  })),
];

export function shopItemId(kind: ShopKind, refId: string): string {
  return `shop:${kind}:${refId}`;
}

export function findShopItem(id: string | null | undefined): ShopItem | null {
  if (!id) return null;
  return SHOP_ITEMS.find((item) => item.id === id) ?? null;
}

export function isGlassSkinId(value: unknown): value is GlassSkinId {
  return typeof value === "string" && (GLASS_SKIN_IDS as readonly string[]).includes(value);
}

export function isProfileThemeId(value: unknown): value is ProfileThemeId {
  return typeof value === "string" && (PROFILE_THEME_IDS as readonly string[]).includes(value);
}

export function glassSkinById(id: GlassSkinId): GlassSkin {
  return GLASS_SKINS.find((skin) => skin.id === id) ?? GLASS_SKINS[0]!;
}

export function profileThemeById(id: ProfileThemeId): ProfileTheme {
  return PROFILE_THEMES.find((theme) => theme.id === id) ?? PROFILE_THEMES[0]!;
}

export function ownsShopItem(bought: string[], itemId: string): boolean {
  return bought.includes(itemId);
}

/** Free items always count as owned; shop items need a wallet purchase. */
export function ownsLookItem(
  bought: string[],
  kind: ShopKind,
  refId: string,
): boolean {
  return bought.includes(shopItemId(kind, refId));
}

export const DEFAULT_ICON: ProfileIconId = "bartender";

export type ProfileLook = {
  icon: ProfileIconId;
  theme: ProfileThemeId;
  glassSkin: GlassSkinId;
  bio: string;
  bartender: BartenderLook;
};

export const DEFAULT_LOOK: ProfileLook = {
  icon: DEFAULT_ICON,
  theme: "classic",
  glassSkin: "classic",
  bio: "",
  bartender: DEFAULT_BARTENDER_LOOK,
};

export const PROFILE_THEME_KEY = "pourProfileTheme";
export const GLASS_SKIN_KEY = "pourGlassSkin";
export const PROFILE_BIO_KEY = "pourProfileBio";
export const PROFILE_BIO_MAX = 120;

export function sanitizeProfileLook(input: {
  icon?: unknown;
  theme?: unknown;
  glassSkin?: unknown;
  bio?: unknown;
  bartender?: unknown;
}): ProfileLook {
  return {
    icon: isProfileIconId(input.icon) ? input.icon : DEFAULT_LOOK.icon,
    theme: isProfileThemeId(input.theme) ? input.theme : DEFAULT_LOOK.theme,
    glassSkin: isGlassSkinId(input.glassSkin) ? input.glassSkin : DEFAULT_LOOK.glassSkin,
    bio: typeof input.bio === "string" ? input.bio.trim().replace(/\s+/g, " ").slice(0, PROFILE_BIO_MAX) : "",
    bartender: sanitizeBartenderLook(input.bartender),
  };
}

function stored(key: string): string | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function persist(key: string, value: string) {
  try {
    if (typeof window !== "undefined") window.localStorage.setItem(key, value);
  } catch {
    // The choice still works for this visit.
  }
}

export function loadGlassSkin(): GlassSkinId {
  const value = stored(GLASS_SKIN_KEY);
  return isGlassSkinId(value) ? value : DEFAULT_LOOK.glassSkin;
}

export function loadProfileTheme(): ProfileThemeId {
  const value = stored(PROFILE_THEME_KEY);
  return isProfileThemeId(value) ? value : DEFAULT_LOOK.theme;
}

export function loadProfileBio(): string {
  return sanitizeProfileLook({ bio: stored(PROFILE_BIO_KEY) ?? "" }).bio;
}

export function saveGlassSkin(id: GlassSkinId) {
  persist(GLASS_SKIN_KEY, id);
}

export function saveProfileTheme(id: ProfileThemeId) {
  persist(PROFILE_THEME_KEY, id);
}

export function saveProfileBio(bio: string) {
  persist(PROFILE_BIO_KEY, sanitizeProfileLook({ bio }).bio);
}
