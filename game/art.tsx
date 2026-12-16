// The drawn pieces of Speed Pour: speed-pourer bottles, mixers, garnish bowls,
// glasses, customers and the rival's view across the bar. Every drawing is a
// plain inline SVG, so the whole game stays one HTML file.

import { useId } from "react";

import type { BarItem, Customer, GlassKey, ItemId } from "@/lib/speed-pour";

/* ------------------------------------------------------------------ pourer */

/** The chrome speed pourer that sits in every spirit bottle: a collar and a spout, no cap. */
export function PourerGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 48" className={className} aria-hidden="true">
      <g transform="translate(1.5 -4)">
        {/* Chrome ring on the bottle mouth */}
        <rect x="6" y="39.5" width="26" height="5.6" rx="2.8" fill="#cfd6dc" />
        <rect x="6" y="42.2" width="26" height="2.9" rx="1.45" fill="#8d979f" />
        <rect x="10" y="40.7" width="9.5" height="1.5" rx=".75" fill="#ffffff" opacity=".9" />
        {/* Chrome fitting that holds the spout */}
        <rect x="14" y="33.6" width="10.4" height="6.6" rx="2.4" fill="#dfe5ea" />
        <rect x="14" y="37.2" width="10.4" height="3" rx="1.5" fill="#8d979f" />
        <rect x="16.2" y="34.8" width="4.6" height="1.4" rx=".7" fill="#ffffff" opacity=".9" />
        {/* Slim chrome spout, upright with a hooked tip */}
        <path
          d="M16.6 35.4 L16.6 25.6 C16.6 17.6 20.6 12.4 33.4 11.6 L33.6 18 C26.8 18.6 23.6 21 23.6 25.8 L23.6 35.4 Z"
          fill="#e3e9ee"
        />
        <path
          d="M22.4 35.4 L22.4 25.8 C22.4 21.6 24.8 19.4 30.4 18.8"
          fill="none"
          stroke="#7b848c"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M18.6 33.6 L18.6 25.8 C18.6 19.4 21.4 14.6 31.6 13.3"
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <ellipse cx="33.8" cy="14.8" rx="1.9" ry="3.2" fill="#2f3338" />
      </g>
    </svg>
  );
}

/* ----------------------------------------------------------------- bottles */

const SPIRIT_TINT: Record<string, { glass: string; deep: string; label: string }> = {
  vodka: { glass: "#cfe6ee", deep: "#8fb6c6", label: "#3f7f9e" },
  gin: { glass: "#bfe0d2", deep: "#79b7a0", label: "#2f8f7a" },
  whiskey: { glass: "#cf8a35", deep: "#95571a", label: "#7a4a1c" },
  rum: { glass: "#b76a30", deep: "#83431b", label: "#6b3e1d" },
  bourbon: { glass: "#d18d3d", deep: "#96561b", label: "#7c4818" },
  tequila: { glass: "#e0d6a4", deep: "#a89d66", label: "#87783a" },
  brandy: { glass: "#b56a3e", deep: "#7e4020", label: "#6b351b" },
  triple_sec: { glass: "#e9b13e", deep: "#b07a1e", label: "#a36a12" },
  campari: { glass: "#d83a48", deep: "#9c1c2b", label: "#9c1f2c" },
  sweet_vermouth: { glass: "#984650", deep: "#64262e", label: "#66272e" },
  dry_vermouth: { glass: "#dcd6ad", deep: "#a9a173", label: "#8a824c" },
  aperol: { glass: "#f28842", deep: "#bd5118", label: "#ae4e18" },
  prosecco: { glass: "#ece2ae", deep: "#bdb176", label: "#8e8247" },
  coffee_liqueur: { glass: "#754b35", deep: "#46281a", label: "#4c2c1c" },
};

/** One of the four spirit bottles, with the chrome speed pourer in its neck. */
export function SpiritBottleArt({ item }: { item: BarItem }) {
  const tint = SPIRIT_TINT[item.id] ?? SPIRIT_TINT["whiskey"]!;
  const label = item.short.toUpperCase();
  const labelLength = Math.min(28, label.length * 5.2);
  return (
    <svg viewBox="0 0 72 134" className="sp-art-svg" aria-hidden="true">
      <path
        d="M30 27 L30 40 C30 44 27 46.5 22.5 49.5 C16 54 13 62 13 72 L13 121 C13 127.5 18 131.5 24 131.5 L48 131.5 C54 131.5 59 127.5 59 121 L59 72 C59 62 56 54 49.5 49.5 C45 46.5 42 44 42 40 L42 27 Z"
        fill={tint.glass}
      />
      <path
        d="M13 100 L13 121 C13 127.5 18 131.5 24 131.5 L48 131.5 C54 131.5 59 127.5 59 121 L59 100 Z"
        fill={tint.deep}
        opacity=".55"
      />
      <path
        d="M19 74 C19 64 22.5 57 27.5 53.5 L27.5 124 C22.5 122.5 19 118 19 111 Z"
        fill="#ffffff"
        opacity=".22"
      />
      <path
        d="M52 76 C52 66 49.5 58.5 45.5 54.5 L52 54.5 C55.5 60 56.5 67 56.5 76 L56.5 122 C54.5 122.5 52.5 122.5 52 122 Z"
        fill="#000000"
        opacity=".18"
      />
      <rect x="28" y="25.5" width="16" height="4" rx="2" fill={tint.deep} />
      <rect x="17" y="74" width="38" height="34" rx="3.5" fill="#f5ead4" />
      <rect x="20" y="77" width="32" height="28" rx="2" fill="none" stroke={tint.label} strokeWidth="1" opacity=".65" />
      <text
        x="36"
        y="93.5"
        textAnchor="middle"
        fontSize="8"
        fontWeight="800"
        fill="#2a1a10"
        textLength={labelLength}
        lengthAdjust="spacingAndGlyphs"
      >
        {label}
      </text>
      <rect x="27" y="98" width="18" height="2.6" rx="1.3" fill={tint.label} />

      {/* Chrome speed pourer: ring on the mouth and a slim upright spout with a hooked tip */}
      <rect x="26.6" y="22.2" width="18.8" height="4.4" rx="2.2" fill="#cfd6dc" />
      <rect x="26.6" y="24.4" width="18.8" height="2.2" rx="1.1" fill="#8d979f" />
      <rect x="28.6" y="22.8" width="7" height="1.3" rx=".65" fill="#ffffff" opacity=".9" />
      <rect x="31.4" y="17.6" width="9.2" height="5.4" rx="2" fill="#dfe5ea" />
      <rect x="31.4" y="20.6" width="9.2" height="2.4" rx="1.2" fill="#8d979f" />
      <rect x="33" y="18.4" width="4" height="1.2" rx=".6" fill="#ffffff" opacity=".9" />
      <path
        d="M33 19.4 L33 13.2 C33 8 36.4 4.8 43.8 4.3 L44 8.4 C39.8 8.8 38.8 10.4 38.8 13.2 L38.8 19.4 Z"
        fill="#e3e9ee"
      />
      <path
        d="M37.6 19.4 L37.6 13.2 C37.6 10.6 38.6 9 41.4 8.5"
        fill="none"
        stroke="#7b848c"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M34.8 18.6 L34.8 13 C34.8 9 37.2 6 42.6 5.4"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <ellipse cx="44.1" cy="6.35" rx="1.35" ry="2.05" fill="#2f3338" />
    </svg>
  );
}

const MIXER_TINT: Record<string, { glass: string; deep: string; cap: string }> = {
  cola: { glass: "#5a3320", deep: "#34190e", cap: "#c53a32" },
  tonic: { glass: "#cdeae4", deep: "#8fbfb7", cap: "#2f8f7a" },
  orange: { glass: "#f2a030", deep: "#c97812", cap: "#d97a18" },
  lime: { glass: "#b3cd4e", deep: "#7f9a2a", cap: "#5c8c2c" },
  soda: { glass: "#d7eff5", deep: "#9bcbd7", cap: "#5c99ab" },
  ginger_beer: { glass: "#d09a46", deep: "#976520", cap: "#7a4a18" },
  cranberry: { glass: "#bf304d", deep: "#871a32", cap: "#6e1528" },
  lemon: { glass: "#f7e471", deep: "#cdb433", cap: "#b09522" },
  simple_syrup: { glass: "#efe3bd", deep: "#c7b588", cap: "#99865a" },
  bitters: { glass: "#7f3c2b", deep: "#531f13", cap: "#3c150d" },
  grenadine: { glass: "#ce243f", deep: "#931127", cap: "#74101f" },
  pineapple: { glass: "#f5d663", deep: "#caa936", cap: "#ae8c25" },
  coconut: { glass: "#f0e6cc", deep: "#c9bc99", cap: "#9b8a66" },
  espresso: { glass: "#634232", deep: "#3a2419", cap: "#2a1911" },
};

/** One of the four mixer bottles. They have screw caps, not pourers. */
export function MixerBottleArt({ item }: { item: BarItem }) {
  const tint = MIXER_TINT[item.id] ?? MIXER_TINT["cola"]!;
  const label = item.short.toUpperCase();
  const labelLength = Math.min(23, label.length * 4.6);
  return (
    <svg viewBox="0 0 60 112" className="sp-art-svg" aria-hidden="true">
      <rect x="22" y="3" width="16" height="9" rx="2.5" fill={tint.cap} />
      <rect x="24" y="4.6" width="7" height="1.8" rx=".9" fill="#ffffff" opacity=".35" />
      <path
        d="M24 12 H36 V24 C42 28 48 35 48 45 L48 99 C48 105 43 109 37 109 L23 109 C17 109 12 105 12 99 L12 45 C12 35 18 28 24 24 Z"
        fill={tint.glass}
      />
      <path d="M12 84 L12 99 C12 105 17 109 23 109 L37 109 C43 109 48 105 48 99 L48 84 Z" fill={tint.deep} opacity=".6" />
      <path
        d="M17.5 48 C17.5 40 21 34.5 25 31.5 L25 103 C20.5 102 17.5 98.5 17.5 93 Z"
        fill="#ffffff"
        opacity=".25"
      />
      <rect x="23" y="14" width="14" height="2.4" rx="1.2" fill="#000000" opacity=".18" />
      <rect x="15" y="56" width="30" height="32" rx="3" fill="#f5ead4" />
      <rect x="17.5" y="58.5" width="25" height="27" rx="1.8" fill="none" stroke={tint.deep} strokeWidth="1" opacity=".7" />
      <text
        x="30"
        y="73"
        textAnchor="middle"
        fontSize="7.4"
        fontWeight="800"
        fill="#2a1a10"
        textLength={labelLength}
        lengthAdjust="spacingAndGlyphs"
      >
        {label}
      </text>
      <rect x="22" y="77.5" width="16" height="2.4" rx="1.2" fill={tint.cap} />
    </svg>
  );
}

/** The four garnish drawings, without a bowl. Drawn in a 60 by 54 box. */
export function GarnishGlyph({ id }: { id: ItemId }) {
  return (
    <g>
      {id === "lime_wedge" ? (
        <g transform="rotate(-10 30 26)">
          <path d="M13 30 A17 17 0 0 1 47 30 Z" fill="#5c9a30" />
          <path d="M17 30 A13 13 0 0 1 43 30 Z" fill="#b7d95c" />
          <path d="M18 28 A12 12 0 0 1 42 28" fill="none" stroke="#f2f7d6" strokeWidth="1.6" />
          <path d="M30 30 L21 22 M30 30 L30 17 M30 30 L39 22" stroke="#8cbb3e" strokeWidth="1.3" />
        </g>
      ) : null}
      {id === "mint" ? (
        <g>
          <path d="M30 34 C29 25 32 16 36 9" fill="none" stroke="#2f7a4c" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="22" cy="24" rx="7.5" ry="3.6" transform="rotate(-32 22 24)" fill="#3fa568" />
          <ellipse cx="38" cy="22" rx="7.5" ry="3.6" transform="rotate(28 38 22)" fill="#37975f" />
          <ellipse cx="25" cy="15" rx="6.5" ry="3.2" transform="rotate(-22 25 15)" fill="#58bd7d" />
          <ellipse cx="39" cy="13" rx="6.5" ry="3.2" transform="rotate(38 39 13)" fill="#4fb175" />
          <ellipse cx="31" cy="8" rx="5.5" ry="2.8" transform="rotate(4 31 8)" fill="#62c588" />
        </g>
      ) : null}
      {id === "cherry" ? (
        <g>
          <path d="M29 16 C31 9 36 6 41 7" fill="none" stroke="#6b3f1f" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M35 9 C39 5 44 6 45 10 C41 13 37 12 35 9 Z" fill="#4f9e52" />
          <circle cx="36" cy="26" r="6.8" fill="#9f1f33" />
          <circle cx="26" cy="23" r="8.6" fill="#c22c43" />
          <circle cx="23" cy="20" r="2.3" fill="#f08a98" opacity=".85" />
        </g>
      ) : null}
      {id === "orange_peel" ? (
        <g fill="none" strokeLinecap="round">
          <path
            d="M16 33 C11 22 21 10 30 16 C38 21 31 33 24 28 C18 23 26 13 37 12 C42 12 46 15 47 19"
            stroke="#d96a12"
            strokeWidth="5"
          />
          <path
            d="M16 33 C11 22 21 10 30 16 C38 21 31 33 24 28 C18 23 26 13 37 12 C42 12 46 15 47 19"
            stroke="#f8a24a"
            strokeWidth="1.6"
          />
          <path d="M40 9 C43 8 46 10 47 13" stroke="#f8a24a" strokeWidth="3" />
        </g>
      ) : null}
      {id === "lemon_wedge" ? (
        <g transform="rotate(8 30 26)">
          <path d="M13 30 A17 17 0 0 1 47 30 Z" fill="#d3a51e" />
          <path d="M17 30 A13 13 0 0 1 43 30 Z" fill="#f5df5d" />
          <path d="M18 28 A12 12 0 0 1 42 28" fill="none" stroke="#fff5bd" strokeWidth="1.6" />
          <path d="M30 30 L21 22 M30 30 L30 17 M30 30 L39 22" stroke="#dcb934" strokeWidth="1.3" />
        </g>
      ) : null}
      {id === "olive" ? (
        <g>
          <path d="M13 9 L47 42" fill="none" stroke="#c7a36a" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="24" cy="23" rx="9" ry="7" transform="rotate(42 24 23)" fill="#73873f" />
          <ellipse cx="38" cy="35" rx="9" ry="7" transform="rotate(42 38 35)" fill="#93a452" />
          <circle cx="24" cy="23" r="2.2" fill="#c84a3c" />
          <circle cx="38" cy="35" r="2.2" fill="#c84a3c" />
          <path d="M18 19 C20 16 23 15 26 16" fill="none" stroke="#b4c56e" strokeWidth="1.3" strokeLinecap="round" opacity=".8" />
        </g>
      ) : null}
      {id === "salt" ? (
        <g>
          <path d="M11 34 C13 25 20 20 30 20 C40 20 47 25 49 34 Z" fill="#f8f5ec" stroke="#c8c3b4" strokeWidth="1.4" />
          <path d="M15 37 H45" stroke="#a6b3bc" strokeWidth="2.2" strokeLinecap="round" opacity=".7" />
          <g fill="#ffffff">
            <circle cx="21" cy="26" r="1.6" />
            <circle cx="27" cy="23" r="1.4" />
            <circle cx="33" cy="25" r="1.7" />
            <circle cx="39" cy="28" r="1.5" />
            <circle cx="29" cy="30" r="1.3" />
          </g>
        </g>
      ) : null}
      {id === "sugar" ? (
        <g>
          <rect x="14" y="27" width="14" height="12" rx="2" fill="#f7edc4" stroke="#cbb983" strokeWidth="1.3" />
          <rect x="27" y="21" width="15" height="13" rx="2" fill="#fcf6dc" stroke="#cbb983" strokeWidth="1.3" />
          <rect x="24" y="33" width="14" height="12" rx="2" fill="#f2e3ac" stroke="#cbb983" strokeWidth="1.3" />
          <path d="M29 25 H40 M16 31 H25 M27 37 H36" stroke="#e6d6a0" strokeWidth="1" strokeLinecap="round" />
        </g>
      ) : null}
    </g>
  );
}

/** One of the four garnish bowls. */
export function GarnishBowlArt({ item }: { item: BarItem }) {
  return (
    <svg viewBox="0 0 60 54" className="sp-art-svg" aria-hidden="true">
      <ellipse cx="30" cy="47" rx="21" ry="3.6" fill="#000000" opacity=".3" />
      <GarnishGlyph id={item.id} />
      <path d="M8 28 C8 41 17 49 30 49 C43 49 52 41 52 28 Z" fill="#ffffff" fillOpacity=".08" stroke="#e9f1f5" strokeOpacity=".65" strokeWidth="1.4" />
      <ellipse cx="30" cy="28" rx="22" ry="4.6" fill="#ffffff" fillOpacity=".05" stroke="#e9f1f5" strokeOpacity=".72" strokeWidth="1.4" />
    </svg>
  );
}

/* ----------------------------------------------------------------- glasses */

export type GlassShape = {
  /** Width over height of the drawing box. */
  aspect: number;
  /** Top and bottom of the drink, in the 100 by 100 box. */
  rim: number;
  floor: number;
  /** Closed paths that make the glass body tint. */
  body: string[];
  /** Stroke paths for the outline and inner base line. */
  lines: string[];
  /** The inside of the bowl, where the drink sits. */
  clip: string;
  /** A jug handle, drawn as a thick line behind the body. */
  handle?: string;
};

export const GLASS_SHAPES: Record<GlassKey, GlassShape> = {
  shot: {
    aspect: 0.95,
    rim: 11,
    floor: 86,
    body: ["M14 8 H86 L73 92 H27 Z"],
    lines: ["M14 8 H86 L73 92 H27 Z", "M24 86 H76"],
    clip: "M18 13 H82 L71 86 H29 Z",
  },
  rocks: {
    aspect: 1,
    rim: 11,
    floor: 89,
    body: ["M5 7 H95 L87 95 H13 Z"],
    lines: ["M5 7 H95 L87 95 H13 Z", "M13 91 H87"],
    clip: "M8 11 H92 L86 89 H14 Z",
  },
  highball: {
    aspect: 0.54,
    rim: 9,
    floor: 91,
    body: ["M14 5 H86 L80 95 H20 Z"],
    lines: ["M14 5 H86 L80 95 H20 Z", "M20 91 H80"],
    clip: "M16 9 H84 L79 91 H21 Z",
  },
  tall: {
    aspect: 0.48,
    rim: 8,
    floor: 92,
    body: ["M13 4 H87 L80 96 H20 Z"],
    lines: ["M13 4 H87 L80 96 H20 Z", "M20 92 H80"],
    clip: "M15 8 H85 L79 92 H21 Z",
  },
  jug: {
    aspect: 0.95,
    rim: 24,
    floor: 93,
    handle: "M85 34 C98 38 98 70 85 75",
    body: [
      "M25 14 C25 10.7 27.7 8 31 8 L63 8 C66.3 8 69 10.7 69 14 L69 21 C79 27 85 38 85 51 L85 82 C85 91 68 96 47 96 C26 96 9 91 9 82 L9 51 C9 38 15 27 25 21 Z",
    ],
    lines: [
      "M25 14 C25 10.7 27.7 8 31 8 L63 8 C66.3 8 69 10.7 69 14 L69 21 C79 27 85 38 85 51 L85 82 C85 91 68 96 47 96 C26 96 9 91 9 82 L9 51 C9 38 15 27 25 21",
      "M25 21 H69",
      "M25 14 L13 9 L19 20",
    ],
    clip: "M28 24 L66 24 C76 30 81 40 81 52 L81 82 C81 89 66 93 47 93 C28 93 13 89 13 82 L13 52 C13 40 18 30 28 24 Z",
  },
};

/** Where a garnish rests in the 100 by 100 glass box. */
function garnishPlacement(id: ItemId, glass: GlassKey): { x: number; y: number; size: number } | null {
  const rim = GLASS_SHAPES[glass].rim;
  const jug = glass === "jug";
  switch (id) {
    case "lime_wedge":
      return { x: jug ? 66 : 76, y: rim - 3, size: 0.8 };
    case "mint":
      return { x: jug ? 48 : 50, y: rim + 10, size: 0.82 };
    case "cherry":
      return { x: jug ? 53 : 56, y: rim + 16, size: 0.82 };
    case "orange_peel":
      return { x: jug ? 36 : 22, y: rim + 2, size: 0.82 };
    case "lemon_wedge":
      return { x: jug ? 66 : 76, y: rim - 3, size: 0.8 };
    case "olive":
      return { x: jug ? 48 : 50, y: rim + 10, size: 0.82 };
    case "salt":
      return { x: jug ? 34 : 22, y: rim + 2, size: 0.78 };
    case "sugar":
      return { x: jug ? 66 : 78, y: rim + 2, size: 0.78 };
    default:
      return null;
  }
}

/** A garnish drawn as real fruit or herbs on the glass, not a liquid layer. */
function GlassGarnish({ id, glass }: { id: ItemId; glass: GlassKey }) {
  const place = garnishPlacement(id, glass);
  if (!place) return null;
  const aspect = GLASS_SHAPES[glass].aspect;
  return (
    <g transform={`translate(${place.x} ${place.y}) scale(${place.size / aspect} ${place.size}) translate(-30 -27)`}>
      <g className="sp-garnish" data-garnish={id}>
        <GarnishGlyph id={id} />
      </g>
    </g>
  );
}

/** The inside of a glass: body tint, clipped liquid layers, then the lines. */
export function GlassBody({
  glass,
  layers,
  total,
  garnishes = [],
}: {
  glass: GlassKey;
  /** Colours from the bottom of the glass up. Garnishes are not layers. */
  layers: string[];
  /** How many pours fill the glass, including garnishes. */
  total: number;
  /** Garnishes added to the drink, drawn as fruit or herbs on the glass. */
  garnishes?: ItemId[];
}) {
  const shape = GLASS_SHAPES[glass];
  const clipId = `sp-glass-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const span = shape.floor - shape.rim;
  const layerHeight = span / Math.max(1, total);
  const shown = layers.slice(0, total);
  return (
    <>
      <defs>
        <clipPath id={clipId}>
          <path d={shape.clip} />
        </clipPath>
      </defs>
      {shape.handle ? (
        <path
          d={shape.handle}
          fill="none"
          stroke="#e6f0f5"
          strokeOpacity=".5"
          strokeWidth="6.5"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
      {shape.body.map((d) => (
        <path key={d} d={d} fill="#e9f3f8" fillOpacity=".075" />
      ))}
      <g clipPath={`url(#${clipId})`}>
        {shown.map((color, index) => (
          <rect
            key={index}
            className="sp-layer"
            x="0"
            y={shape.floor - (index + 1) * layerHeight}
            width="100"
            height={layerHeight + 0.4}
            fill={color}
          />
        ))}
      </g>
      {shape.lines.map((d) => (
        <path
          key={d}
          d={d}
          fill="none"
          stroke="#eef5f8"
          strokeOpacity=".85"
          strokeWidth="1.7"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {garnishes.map((id, index) => (
        <GlassGarnish key={`${id}-${index}`} id={id} glass={glass} />
      ))}
    </>
  );
}

/** A full glass that sizes itself from a CSS height. */
export function GlassSvg({
  glass,
  layers,
  total,
  height,
  label,
  garnishes = [],
}: {
  glass: GlassKey;
  layers: string[];
  total: number;
  /** Any CSS height, or a number of pixels. */
  height: number | string;
  /** When set, the glass is readable by a screen reader. */
  label?: string;
  /** Garnishes added to the drink, drawn as fruit or herbs on the glass. */
  garnishes?: ItemId[];
}) {
  const shape = GLASS_SHAPES[glass];
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{ height, aspectRatio: String(shape.aspect) }}
      className="sp-glass-svg"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <GlassBody glass={glass} layers={layers} total={total} garnishes={garnishes} />
    </svg>
  );
}

/* --------------------------------------------------------------- customers */

type Look = { bg: string; skin: string; hair: string; shirt: string; style: number };

const LOOKS: Look[] = [
  { bg: "#E9B45C", skin: "#B96D40", hair: "#241812", shirt: "#2F6F63", style: 1 },
  { bg: "#7FB7C9", skin: "#E3B08A", hair: "#5A3A22", shirt: "#8C3F36", style: 0 },
  { bg: "#D98C7A", skin: "#8A5535", hair: "#14100E", shirt: "#344C78", style: 2 },
  { bg: "#9FC48A", skin: "#F0C39C", hair: "#C08A3E", shirt: "#5B3E6E", style: 0 },
  { bg: "#C9A6D6", skin: "#6F432B", hair: "#1C1410", shirt: "#2F6F63", style: 3 },
  { bg: "#E6C46F", skin: "#D9A278", hair: "#8A5A32", shirt: "#3F5D7A", style: 1 },
  { bg: "#8FB8D8", skin: "#9A5E3A", hair: "#231712", shirt: "#B0563F", style: 0 },
  { bg: "#E39B84", skin: "#F2CDB0", hair: "#D9B36A", shirt: "#3E6E58", style: 2 },
  { bg: "#A8C9A0", skin: "#C58B62", hair: "#3B2A1E", shirt: "#7A4A2E", style: 1 },
  { bg: "#D7B07F", skin: "#7C4B30", hair: "#120E0C", shirt: "#44608A", style: 4 },
];

/** A small round portrait for the customer at the bar. */
export function CustomerAvatar({ customer, size = 40 }: { customer: Customer; size?: number }) {
  const look = LOOKS[customer.look % LOOKS.length] ?? LOOKS[0]!;
  const clipId = `sp-face-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className="sp-avatar" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <circle cx="24" cy="24" r="24" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <circle cx="24" cy="24" r="24" fill={look.bg} />
        <path d="M5 48 C7 38 14 33.5 24 33.5 C34 33.5 41 38 43 48 Z" fill={look.shirt} />
        <rect x="20.5" y="27" width="7" height="9" rx="3.5" fill={look.skin} />
        <circle cx="24" cy="21.5" r="10.2" fill={look.skin} />
        {/* Hair: a cap for everyone, then the style on top. */}
        {look.style === 3 ? (
          <>
            <path d="M12.6 18.6 C12.6 10.2 18 6 24 6 C30 6 35.4 10.2 35.4 18.6 Z" fill={look.shirt} />
            <rect x="10.5" y="17.2" width="27" height="3.2" rx="1.6" fill={look.shirt} />
          </>
        ) : (
          <>
            <path
              d="M13.6 22.5 C13.6 12.4 18.2 8 24 8 C29.8 8 34.4 12.4 34.4 22.5 C32 17.4 28.4 15.4 24 15.4 C19.6 15.4 16 17.4 13.6 22.5 Z"
              fill={look.hair}
            />
            {look.style === 0 ? (
              <path
                d="M13.2 20 C11.4 27 12.4 32 15.4 35 L17.4 33.6 C15.4 29.6 15.6 25.4 16.6 21.6 Z M34.8 20 C36.6 27 35.6 32 32.6 35 L30.6 33.6 C32.6 29.6 32.4 25.4 31.4 21.6 Z"
                fill={look.hair}
              />
            ) : null}
            {look.style === 1 ? (
              <path d="M14 16 C17 11.4 21 10 24 10 C28 10 31.4 11.6 34 16 C31 13.8 28 13.2 24 13.2 C20 13.2 17 13.8 14 16 Z" fill={look.hair} />
            ) : null}
            {look.style === 2 ? <circle cx="24" cy="8.4" r="4.2" fill={look.hair} /> : null}
            {look.style === 4 ? (
              <g fill={look.hair}>
                <circle cx="16.4" cy="14" r="4.2" />
                <circle cx="21" cy="10" r="4.4" />
                <circle cx="27" cy="10" r="4.4" />
                <circle cx="31.6" cy="14" r="4.2" />
                <circle cx="14" cy="19.6" r="3.4" />
                <circle cx="34" cy="19.6" r="3.4" />
              </g>
            ) : null}
          </>
        )}
        <circle cx="20.3" cy="22.2" r="1.25" fill="#2a1a10" />
        <circle cx="27.7" cy="22.2" r="1.25" fill="#2a1a10" />
        <path d="M20.4 26.2 Q24 29 27.6 26.2" fill="none" stroke="#2a1a10" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}
