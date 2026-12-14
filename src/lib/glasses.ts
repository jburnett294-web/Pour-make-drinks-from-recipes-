/**
 * The standard glasses the app can draw. Every page reads this list, so the
 * builder, the recipe book and the small glass icons all show the same shapes.
 *
 * Each shape is drawn in a 100 by 100 box whose width over height is `aspect`,
 * so it is never stretched. `rim` to `floor` is the inside of the bowl, where
 * the drink sits.
 */

export type GlassId =
  | "rocks"
  | "highball"
  | "tall"
  | "cocktail"
  | "martini"
  | "coupe"
  | "flute"
  | "wine"
  | "mug"
  | "dispenser";

export type Glass = {
  id: GlassId;
  /** The name a recipe uses for this glass. */
  label: string;
  /** The short name on a picker. */
  short: string;
  /** What a full pour in this glass comes to, in ounces. */
  oz: number;
  /** Width over height of the drawing box. */
  aspect: number;
  /** The lines of the glass: bowl, stem, foot and handle. */
  outline: string[];
  /** Parts that sit in front of the glass and hide the lines behind them. */
  solid?: string[];
  /** The inside of the bowl, where the drink sits. */
  clip: string;
  /** The same bowl as a CSS polygon, for the recipe page. */
  clipCss: string;
  /** The bowl's inside top and bottom, as a percentage of the box. */
  rim: number;
  floor: number;
  /** The bowl's inside width at the rim and at the floor. */
  topL: number;
  topR: number;
  bottomL: number;
  bottomR: number;
};

export const GLASSES: Glass[] = [
  {
    id: "rocks",
    label: "Rocks glass",
    short: "Rocks",
    oz: 8,
    aspect: 1,
    // One silhouette, with a base line inside it, so the glass has no joints.
    outline: ["M5 7 H95 L87 95 H13 Z", "M13 91 H87"],
    clip: "M8 11 H92 L86 89 H14 Z",
    clipCss: "polygon(8% 0, 92% 0, 86% 100%, 14% 100%)",
    rim: 11,
    floor: 89,
    topL: 8,
    topR: 92,
    bottomL: 14,
    bottomR: 86,
  },
  {
    id: "highball",
    label: "Highball glass",
    short: "Highball",
    oz: 12,
    aspect: 0.52,
    outline: ["M14 5 H86 L80 95 H20 Z", "M20 91 H80"],
    clip: "M16 9 H84 L79 91 H21 Z",
    clipCss: "polygon(16% 0, 84% 0, 79% 100%, 21% 100%)",
    rim: 9,
    floor: 91,
    topL: 16,
    topR: 84,
    bottomL: 21,
    bottomR: 79,
  },
  {
    // The everyday American tall glass: a 16 oz tumbler, the size of a pint glass.
    id: "tall",
    label: "Tall glass",
    short: "Tall",
    oz: 16,
    aspect: 0.46,
    outline: ["M13 4 H87 L80 96 H20 Z", "M20 92 H80"],
    clip: "M15 8 H85 L79 92 H21 Z",
    clipCss: "polygon(15% 0, 85% 0, 79% 100%, 21% 100%)",
    rim: 8,
    floor: 92,
    topL: 15,
    topR: 85,
    bottomL: 21,
    bottomR: 79,
  },
  {
    id: "cocktail",
    label: "Cocktail glass",
    short: "Cocktail",
    oz: 3.5,
    aspect: 0.62,
    outline: ["M6 8 H94 L53 42 L52 84 H66 L70 93 H30 L34 84 H48 L47 42 Z"],
    // The clip follows the inside of the V, close to the walls, so the drink fills
    // the whole bowl and the outline still covers its edge.
    clip: "M8 9 H92 L52.5 40.5 H47.5 Z",
    clipCss: "polygon(8% 0, 92% 0, 52.5% 100%, 47.5% 100%)",
    rim: 9,
    floor: 41,
    topL: 8,
    topR: 92,
    bottomL: 47.5,
    bottomR: 52.5,
  },
  {
    id: "martini",
    label: "Martini glass",
    short: "Martini",
    oz: 6,
    aspect: 0.72,
    outline: ["M3 6 H97 L54 46 L53 85 H69 L74 93 H26 L31 85 H47 L46 46 Z"],
    // The liquid reaches the walls of the V, with a small flat foot at the stem.
    clip: "M4.5 7 H95.5 L54.5 44.5 H46.5 Z",
    clipCss: "polygon(4.5% 0, 95.5% 0, 54.5% 100%, 46.5% 100%)",
    rim: 7,
    floor: 45,
    topL: 4.5,
    topR: 95.5,
    bottomL: 46.5,
    bottomR: 54.5,
  },
  {
    id: "coupe",
    label: "Coupe glass",
    short: "Coupe",
    oz: 6,
    aspect: 0.8,
    outline: ["M4 8 H96 C96 30 79 44 56 44 L52 44 L52 84 H68 L73 93 H27 L32 84 H48 L48 44 L44 44 C21 44 4 30 4 8 Z"],
    clip: "M7 11 H93 C93 29 78 41 50 41 C22 41 7 29 7 11 Z",
    clipCss: "polygon(7% 0, 93% 0, 88% 50%, 72% 88%, 28% 88%, 12% 50%)",
    rim: 11,
    floor: 41,
    topL: 7,
    topR: 93,
    bottomL: 28,
    bottomR: 72,
  },
  {
    id: "flute",
    label: "Flute glass",
    short: "Flute",
    oz: 6,
    aspect: 0.42,
    outline: ["M30 4 H70 L68 47 L54 47 L54 85 H66 L70 93 H30 L34 85 H46 L46 47 L32 47 Z"],
    clip: "M32 8 H68 L67 47 H33 Z",
    clipCss: "polygon(32% 0, 68% 0, 67% 100%, 33% 100%)",
    rim: 8,
    floor: 47,
    topL: 32,
    topR: 68,
    bottomL: 33,
    bottomR: 67,
  },
  {
    id: "wine",
    label: "Wine glass",
    short: "Wine",
    oz: 6,
    aspect: 0.68,
    outline: ["M18 8 C18 22 8 26 8 38 C8 50 30 52 47 52 L47 86 H33 L29 93 H71 L67 86 H53 L53 52 C70 52 92 50 92 38 C92 26 82 22 82 8 Z"],
    clip: "M20 11 C20 23 11 27 11 37 C11 48 31 51 50 51 C69 51 89 48 89 37 C89 27 80 23 80 11 Z",
    // Many points keep the tint inside the round bowl: six corners showed as straight edges.
    clipCss:
      "polygon(20% 0, 80% 0, 81% 10%, 83.5% 24%, 86.5% 44%, 89% 65%, 89% 79%, 88% 91%, 84% 96%, 78% 99%, 69% 100%, 50% 100%, 31% 100%, 22% 99%, 16% 96%, 12% 91%, 11% 79%, 11% 65%, 13.5% 44%, 16.5% 24%, 19% 10%)",
    rim: 11,
    floor: 51,
    topL: 20,
    topR: 80,
    bottomL: 30,
    bottomR: 70,
  },
  {
    id: "mug",
    label: "Mug",
    short: "Mug",
    oz: 12,
    aspect: 0.9,
    outline: ["M8 11 H78 L74 92 H12 Z", "M12 91 H74", "M78 26 C94 26 94 58 74 58"],
    clip: "M11 15 H75 L72 90 H14 Z",
    clipCss: "polygon(11% 0, 75% 0, 72% 100%, 14% 100%)",
    rim: 15,
    floor: 90,
    topL: 11,
    topR: 75,
    bottomL: 14,
    bottomR: 72,
  },
  {
    id: "dispenser",
    label: "Jug",
    short: "Jug",
    oz: 196,
    aspect: 0.78,
    outline: [
      // One body with a lid, then the knob. The tap is a solid piece in front.
      "M18 6 H82 L84 14 C88 18 90 24 90 32 L90 78 C90 90 74 94 50 94 C26 94 10 90 10 78 L10 32 C10 24 12 18 16 14 Z",
      "M48 6 V2 H52 V6",
      "M17 14 H83",
    ],
    // The tap sits in front of the glass, so the body's line does not show through it.
    // It is a cooler tap: a round push button on a rounded housing, with a short spout
    // that points at the person, so its round opening faces the front.
    solid: [
      // The short spout tube below the button.
      "M46 90 H54 V94.5 C54 96.9 52.2 98.5 50 98.5 C47.8 98.5 46 96.9 46 94.5 Z",
      // The rounded housing, wider at the bottom, against the jug.
      "M50 76 C55.2 76 59 79.8 59 85 C59 87.2 60 88.2 61 88.8 C62.3 89.6 62.7 90.3 62.7 91 C62.7 91.9 61.9 92.5 61 92.5 H39 C38.1 92.5 37.3 91.9 37.3 91 C37.3 90.3 37.7 89.6 39 88.8 C40 88.2 41 87.2 41 85 C41 79.8 44.8 76 50 76 Z",
      // The round button itself.
      "M43.2 84.5 A6.8 6.8 0 1 1 56.8 84.5 A6.8 6.8 0 1 1 43.2 84.5 Z",
      // The open mouth of the spout, facing the front.
      "M47.1 95.2 A2.9 2.6 0 1 1 52.9 95.2 A2.9 2.6 0 1 1 47.1 95.2 Z",
    ],
    clip: "M14 18 H86 L88 32 L88 78 C88 88 72 91 50 91 C28 91 12 88 12 78 L12 32 Z",
    clipCss: "polygon(14% 0, 86% 0, 88% 25%, 88% 85%, 70% 100%, 30% 100%, 12% 85%, 12% 25%)",
    rim: 18,
    floor: 91,
    topL: 14,
    topR: 86,
    bottomL: 12,
    bottomR: 88,
  },
];

/** What a full pour in each glass comes to, in ounces. */
export const GLASS_OZ: Record<string, number> = Object.fromEntries(
  GLASSES.map((glass) => [glass.label, glass.oz]),
);

export function glassById(id: GlassId): Glass {
  return GLASSES.find((glass) => glass.id === id) ?? GLASSES[0]!;
}

/** The standard glass a recipe's glass name asks for. */
export function glassStyleFor(name: string): GlassId {
  const kind = name.toLowerCase();
  if (/flute|champagne/.test(kind)) return "flute";
  if (/coupe/.test(kind)) return "coupe";
  if (/martini/.test(kind)) return "martini";
  if (/wine/.test(kind)) return "wine";
  if (/dispenser|pumpkin|tap|jug/.test(kind)) return "dispenser";
  if (/mug|copper|mule/.test(kind)) return "mug";
  if (/rocks|tumbler|old.fashioned|lowball/.test(kind)) return "rocks";
  if (/tall/.test(kind)) return "tall";
  if (/highball|collins|sling|hurricane/.test(kind)) return "highball";
  if (/cocktail|nick|nora|sour/.test(kind)) return "cocktail";
  return "highball";
}

export function glassForStyle(name: string): Glass {
  return glassById(glassStyleFor(name));
}

const PATH_TOKEN = /[A-Za-z]|-?\d*\.?\d+/g;

/**
 * The real bowl path, moved into the rim-to-floor box and scaled to 0..100.
 * A CSS clip can then follow the round glass wall instead of a straight polygon.
 */
export function liquidClipPath(glass: Glass): string {
  const span = Math.max(1, glass.floor - glass.rim);
  const round = (value: number) => Math.round(value * 100) / 100;
  const tokens = glass.clip.match(PATH_TOKEN) ?? [];
  const out: string[] = [];
  let command = "";
  let numbers: number[] = [];

  const flush = () => {
    if (!command || numbers.length === 0) return;
    if (command === "H") {
      out.push(`H${numbers.map((n) => round(n)).join(" ")}`);
    } else if (command === "V") {
      out.push(`V${numbers.map((n) => round(((n - glass.rim) / span) * 100)).join(" ")}`);
    } else {
      const points: string[] = [];
      for (let at = 0; at + 1 < numbers.length; at += 2) {
        points.push(
          `${round(numbers[at]!)},${round(((numbers[at + 1]! - glass.rim) / span) * 100)}`,
        );
      }
      out.push(`${command}${points.join(" ")}`);
    }
    numbers = [];
  };

  for (const token of tokens) {
    if (/[A-Za-z]/.test(token)) {
      flush();
      command = token.toUpperCase();
      if (command === "Z") {
        out.push("Z");
        command = "";
      }
      continue;
    }
    numbers.push(Number(token));
  }
  flush();
  return out.join(" ");
}

/** The inside edge of the bowl at a height, so a wing starts on the glass wall. */
export function glassEdgeAt(glass: Glass, y: number): { left: number; right: number } {
  const t = Math.max(0, Math.min(1, (y - glass.rim) / Math.max(1, glass.floor - glass.rim)));
  return {
    left: glass.topL + (glass.bottomL - glass.topL) * t,
    right: glass.topR + (glass.bottomR - glass.topR) * t,
  };
}
