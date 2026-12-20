import { ShopFlair } from "./ShopFlair";
// Accessories share the portrait artboard with the face and uniform.

import type { BartenderOutfit, FlairId } from "@/lib/bartender";

import { INK } from "./bartenderFace";
import { mixHex } from "./bartenderHair";

export { FacialHairFront } from "./facialHair";

const TORSO =
  "M6 122 C8 108 20 100 38 95.6 C44 93.8 48.6 92 52 90.4 L68 90.4 C71.4 92 76 93.8 82 95.6 C100 100 112 108 114 122 Z";

function Sparkle({ x, y, size, color }: { x: number; y: number; size: number; color: string }) {
  const slim = size * 0.34;
  return (
    <path
      d={`M${x} ${y - size} L${x + slim} ${y - slim} L${x + size} ${y} L${x + slim} ${y + slim} L${x} ${y + size} L${x - slim} ${y + slim} L${x - size} ${y} L${x - slim} ${y - slim} Z`}
      fill={color}
      stroke={INK}
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  );
}

function Flower({
  cx,
  cy,
  petal,
  center,
}: {
  cx: number;
  cy: number;
  petal: string;
  center: string;
}) {
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <path
        d="M-3.9 -3.6C-5 -9 4.7 -9 3.9 -3.6C10 -5.7 10.1 3.3 5 3C7 8.1 1.25 10 0 5.1C-3.2 10 -8 6 -5 3C-10.3 3.7 -10 -5.6 -3.9 -3.6Z"
        stroke={INK}
        strokeWidth="1.43"
        fill={petal}
      />
      <path
        d="M-6 -.5Q-4.1 -3 -1 0L2 -3.4L1.8 -.1L6 -.7 L2 2L3 5L0 2.4L-3 5L-2 1Z"
        fill={mixHex(petal, INK, 0.27)}
      />
      <circle r="2.7" fill={center} stroke={INK} strokeWidth="1" />
      <circle cx="-.8" cy="-1.2" r=".7" fill="#fff7dd" />
    </g>
  );
}
function GoldHoop({ cx }: { cx: number }) {
  return (
    <g transform={`translate(${cx} 68)`} stroke={INK} strokeLinejoin="round">
      <ellipse rx="3.68" ry="4.7" cy="4.34" fill="none" strokeWidth="3.8" />
      <ellipse rx="3.68" ry="4.7" cy="4.34" fill="none" stroke="#e7982a" strokeWidth="1.86" />
      <path
        d="M-3.68 5Q-3.45 8 0 9M3.68 3L3.2 1.6"
        stroke="#ffeb93"
        strokeLinecap="round"
        strokeWidth="1.45"
        fill="none"
      />
      <circle r="1.82" strokeWidth="1.03" fill="#ffce5e" />
      <circle cx="-.52" cy="-.63" r=".62" fill="white" stroke="none" />
    </g>
  );
}

export function FlairFront({ flair, templeWidth = 26 }: { flair: FlairId; templeWidth?: number }) {
  if (flair === "earrings")
    return (
      <g>
        <GoldHoop cx={60 - templeWidth - 2.8} />
        <GoldHoop cx={60 + templeWidth + 2.8} />
      </g>
    );
  if (flair === "shades")
    return (
      <g stroke={INK} strokeWidth="1.18" strokeLinejoin="round">
        <path d="M30 54L60 52Q75 52 89 54L88 56L61 57L30 56Z" fill="#efac3b" />
        {[false, true].map((side) => (
          <g key={String(side)} transform={side ? "translate(120 0) scale(-1 1)" : undefined}>
            <path
              d="M34.5 51Q47.5 48.4 58.6 52L59.4 53.6C59.4 63.4 55.4 68 46.4 67Q35 67 34.5 51Z"
              fill="#ffcf53"
            />
            <path
              d="M36.9 52.76 Q48 50.8 57.3 53.91 C57.3 61.3 54.1 65 47.28 64.81 Q37.94 65 36.9 52.76Z"
              fill="#281d21"
              strokeWidth="1.14"
            />
            <path
              d="M38.3 53.4L45.2 52.7L39.9 60.2Z M47.2 53L51 53L42.94 62.8L41.4 61.41Z"
              stroke="none"
              fill="#fff"
              opacity=".16"
            />
            <path d="M38.4 52.24L45 51.59" stroke="#fff8d8" strokeWidth=".82" />
          </g>
        ))}
      </g>
    );
  if (flair === "crown")
    return (
      <g stroke={INK} strokeWidth="1.84" strokeLinejoin="round">
        <path d="M36 30L33 9Q43 20 48 19L60 5L72 19Q80 18 87 9L84 30Z" fill="#ffca4c" />
        <path
          d="M35.1 13.5L45 24.1L48.91 19.1L51 24.2L60 8.15L69 24.2L71.82 19.05L74.1 24.6L85 13.5L82 29H38Z"
          fill="#e48a26"
          stroke="none"
        />
        <path d="M35 28 Q60 24 85 28L84 34Q60 30 36 34Z" fill="#ffca4c" />
        <path d="M39 29Q49 27.73 56 27.94" strokeWidth="1" stroke="#fff5a9" strokeLinecap="round" />
        <path d="M60 10L65.22 17.55L60 23.68L54.78 17.55Z" fill="#df3955" strokeWidth="1.34" />
        <path d="M60 12.1V17.6H56.27Z" fill="#ffb4a7" stroke="none" />
        {[43, 77].map((cx) => (
          <circle key={cx} cx={cx} cy="22.9" r="2.22" strokeWidth="1" fill="#58c7b5" />
        ))}
      </g>
    );
  if (flair === "party")
    return (
      <g stroke={INK} strokeLinejoin="round">
        <path d="M41 24L60 3L79 24Q61 20 41 24Z" fill="#f26688" strokeWidth="1.7" />
        <path d="M60 4L68 21.3L77 23Z" fill="#b84168" stroke="none" />
        <path d="M47.7 17Q60 12 72.28 17L69 13Q60 9 51 13Z" fill="#7de0d1" strokeWidth=".8" />
        <path d="M40 22Q60 17.77 80 22L79 25Q60 21.4 41 25Z" fill="#ffe6ac" strokeWidth="1.28" />
        <circle cx="60" cy="4" r="3.7" fill="#ffc250" strokeWidth="1.67" />
        <circle cx="59" cy="2.7" r="1.25" fill="#fff8d8" stroke="none" />
      </g>
    );
  if (flair === "flowers")
    return (
      <g>
        <path
          d="M35 29C26 30 28 37 25 39Q33 40 35 34Q60 21 85 34Q87 40 95 39 C92 37 94 30 85 29 Q60 16 35 29Z"
          fill="#419667"
          stroke={INK}
          strokeWidth="1.34"
        />
        <Flower cx={34} cy={30.3} petal="#ff8fa8" center="#fff3c4" />
        <Flower cx={46.6} cy={25.8} petal="#ffd166" center="#e2694b" />
        <Flower cx={60} cy={24} petal="#e6296b" center="#fff3c4" />
        <Flower cx={73.4} cy={25.8} petal="#ffd166" center="#e2694b" />
        <Flower cx={86} cy={30.3} petal="#ff8fa8" center="#fff3c4" />
      </g>
    );
  if (flair === "halo")
    return (
      <g fill="none" strokeLinecap="round">
        <path d="M17 22C18 38 102 38 103 22" stroke={INK} strokeWidth="4.5" />
        <path d="M17 22C18 38 102 38 103 22" stroke="#ffce56" strokeWidth="2.72" />
        <path d="M27 29Q33 32 50 33.38" stroke="#fff4cf" strokeWidth=".93" />
      </g>
    );
  return <ShopFlair flair={flair} />;
}
export function FlairBack({ flair }: { flair: FlairId }) {
  if (flair !== "halo") return null;
  return (
    <>
      <circle cx="60" cy="58" r="52" fill="#fff3c4" opacity="0.24" />
      <path d="M17 22C17 6 103 6 103 22" stroke={INK} fill="none" strokeWidth="4.4" />
      <path d="M17 22C17 6 103 6 103 22" stroke="#ffcf54" strokeWidth="2.7" fill="none" />
      <Sparkle x={15} y={28} size={6} color="#ffd45c" />
      <Sparkle x={105} y={31} size={5} color="#ff8fa8" />
      <Sparkle x={25} y={14} size={4} color="#7bd47d" />
      <Sparkle x={97} y={13} size={4} color="#b9a7ff" />
      <Sparkle x={11} y={69} size={4} color="#ffd45c" />
      <Sparkle x={109} y={70} size={3.5} color="#7bd47d" />
    </>
  );
}

/** Clothing shapes with the Standard Tuxedo as the main look. */
export function OutfitLayer({ outfit }: { outfit: BartenderOutfit }) {
  const shade = mixHex(outfit.main, "#000000", 0.28);
  const light = mixHex(outfit.main, "#ffffff", 0.22);
  const body = {
    fill: outfit.main,
    stroke: INK,
    strokeWidth: 2.4,
    strokeLinejoin: "round" as const,
  };

  if (outfit.kind === "tuxedo") {
    const bow = outfit.accentColor;
    const bowShade = mixHex(bow, "#000000", 0.35);
    return (
      <g>
        <path d={TORSO} {...body} />
        <path
          d="M80 95.6 C100 100 112 108 114.4 122 H104 C102 111 94 103 82 99.6 Z"
          fill={shade}
          opacity="0.35"
        />
        {/* White shirt front. */}
        <path
          d="M49 91.4 L60 101.4 L71 91.4 L74.6 122 H45.4 Z"
          fill={outfit.inner}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M60 101.4 V122"
          fill="none"
          stroke={mixHex(outfit.inner, "#9a8a76", 0.35)}
          strokeWidth="1.2"
        />
        {/* Jacket lapels. */}
        <path
          d="M46.4 91.2 L58.8 102.4 L52.4 122 H43.4 L41.2 95.8 Z"
          fill={outfit.trim}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M73.6 91.2 L61.2 102.4 L67.6 122 H76.6 L78.8 95.8 Z"
          fill={outfit.trim}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M43.6 97.6 L52.6 104.8 M76.4 97.6 L67.4 104.8"
          fill="none"
          stroke={mixHex(outfit.trim, "#ffffff", 0.28)}
          strokeWidth="1.3"
          strokeLinecap="round"
          opacity="0.35"
        />
        {/* Shirt collar fold. */}
        <path
          d="M51 92.4 L60 100 L69 92.4"
          fill="none"
          stroke={INK}
          strokeWidth="1.8"
          strokeLinejoin="round"
          opacity="0.85"
        />
        {/* Buttons. */}
        <circle cx="60" cy="108.4" r="1.8" fill={bowShade} stroke={INK} strokeWidth="1.2" />
        <circle cx="60" cy="115.2" r="1.8" fill={bowShade} stroke={INK} strokeWidth="1.2" />
        {/* Bow tie. */}
        <path
          d="M58.8 98.2 L48.2 93.6 Q46.6 98.2 48.2 102.8 Z"
          fill={bow}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M61.2 98.2 L71.8 93.6 Q73.4 98.2 71.8 102.8 Z"
          fill={bow}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <rect
          x="56.6"
          y="94.8"
          width="6.8"
          height="6.8"
          rx="2.2"
          fill={bowShade}
          stroke={INK}
          strokeWidth="2"
        />
      </g>
    );
  }

  if (outfit.kind === "vest") {
    return (
      <g>
        <path d={TORSO} {...body} />
        <path
          d="M80 95.6 C100 100 112 108 114.4 122 H106 C103 111 95 104 82 100 Z"
          fill={shade}
          opacity="0.24"
        />
        {/* White shirt front. */}
        <path
          d="M49 91.4 L60 101.4 L71 91.4 L74.6 122 H45.4 Z"
          fill={outfit.inner}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M60 101.4 V122"
          fill="none"
          stroke={mixHex(outfit.inner, "#9a8a76", 0.35)}
          strokeWidth="1.2"
        />
        {/* Vest panels. */}
        <path
          d="M36.4 96.6 C40 93 45.6 91.4 49.4 90.8 L56.6 102.2 L53.6 122 H34 C32.4 113 33.4 103.4 36.4 96.6 Z"
          fill={outfit.main}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M83.6 96.6 C80 93 74.4 91.4 70.6 90.8 L63.4 102.2 L66.4 122 H86 C87.6 113 86.6 103.4 83.6 96.6 Z"
          fill={outfit.main}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M38 98.8 C41.4 95.8 45.2 94.2 48.2 93.4 M82 98.8 C78.6 95.8 74.8 94.2 71.8 93.4"
          fill="none"
          stroke={light}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.45"
        />
        <path
          d="M51 92.4 L60 100 L69 92.4"
          fill="none"
          stroke={INK}
          strokeWidth="1.8"
          strokeLinejoin="round"
          opacity="0.85"
        />
        <circle cx="60" cy="107" r="1.8" fill={outfit.accentColor} stroke={INK} strokeWidth="1.2" />
        <circle cx="60" cy="114" r="1.8" fill={outfit.accentColor} stroke={INK} strokeWidth="1.2" />
      </g>
    );
  }

  if (outfit.kind === "tee") {
    return (
      <g>
        <path d={TORSO} {...body} />
        <path
          d="M80 95.6 C98 100 110 108 113 120"
          fill="none"
          stroke={shade}
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.35"
        />
        <path
          d="M47.6 90.6 C51.6 99.4 68.4 99.4 72.4 90.6"
          fill="none"
          stroke={INK}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M49 91.2 C52.8 97.8 67.2 97.8 71 91.2"
          fill="none"
          stroke={outfit.inner}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M29.6 101 C26.8 108 26.4 115 27.6 122 M90.4 101 C93.2 108 93.6 115 92.4 122"
          fill="none"
          stroke={outfit.trim}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    );
  }

  if (outfit.kind === "hoodie") {
    return (
      <g>
        <path d={TORSO} {...body} />
        <path
          d="M80 95.6 C98 100 110 108 113 120"
          fill="none"
          stroke={shade}
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.35"
        />
        <path
          d="M36.4 95.2 C39 83.8 50.6 82.6 60 91 C69.4 82.6 81 83.8 83.6 95.2 C78.4 102 69 97 60 99.4 C51 97 41.6 102 36.4 95.2 Z"
          fill={outfit.inner}
          stroke={INK}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M54 99.6 V111.4 M66 99.6 V111.4"
          fill="none"
          stroke={outfit.accentColor}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="54" cy="114" r="2" fill={outfit.accentColor} stroke={INK} strokeWidth="1.2" />
        <circle cx="66" cy="114" r="2" fill={outfit.accentColor} stroke={INK} strokeWidth="1.2" />
        <path
          d="M43.6 114.2 H76.4 L79.2 122 H40.8 Z"
          fill={outfit.inner}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M29.6 101 C26.8 108 26.4 115 27.6 122 M90.4 101 C93.2 108 93.6 115 92.4 122"
          fill="none"
          stroke={outfit.trim}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    );
  }

  if (outfit.kind === "denim") {
    return (
      <g>
        <path d={TORSO} {...body} />
        <path
          d="M49 91.4 L60 100.6 L71 91.4 L73.6 122 H46.4 Z"
          fill={outfit.inner}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M45.6 91.2 L58.2 101 L51.4 122 H41.6 L38.8 96 Z"
          fill={outfit.trim}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M74.4 91.2 L61.8 101 L68.6 122 H78.4 L81.2 96 Z"
          fill={outfit.trim}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M60.6 101 V122 M54.6 107.6 H58.6 M65.4 107.6 H61.4"
          fill="none"
          stroke={shade}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle cx="60.2" cy="105" r="1.7" fill="#f4f6f8" stroke={INK} strokeWidth="1.2" />
        <circle cx="60.2" cy="112.2" r="1.7" fill="#f4f6f8" stroke={INK} strokeWidth="1.2" />
        <circle cx="60.2" cy="119.4" r="1.7" fill="#f4f6f8" stroke={INK} strokeWidth="1.2" />
        <path
          d="M41 104 L46.4 112 M79 104 L73.6 112"
          fill="none"
          stroke={outfit.accentColor}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray="3 3.4"
        />
      </g>
    );
  }

  // Bar apron over a dark work shirt.
  return (
    <g>
      <path d={TORSO} {...body} />
      <path
        d="M80 95.6 C98 100 110 108 113 120"
        fill="none"
        stroke={shade}
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.4"
      />
      <path
        d="M51 92.4 L60 100 L69 92.4"
        fill="none"
        stroke={INK}
        strokeWidth="1.8"
        strokeLinejoin="round"
        opacity="0.85"
      />
      {/* Apron straps and bib. */}
      <path
        d="M53 98.2 L49.6 88.8 M67 98.2 L70.4 88.8"
        fill="none"
        stroke={outfit.trim}
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      <path
        d="M44.6 99.4 H75.4 V122 H44.6 Z"
        fill={outfit.inner}
        stroke={INK}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M55.4 107.6 H64.6 V117 H55.4 Z"
        fill="none"
        stroke={outfit.trim}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M60 99.6 V107.6" fill="none" stroke={outfit.trim} strokeWidth="2" />
    </g>
  );
}
