// Clean flat cartoon outfits, facial hair and flair for the Pour bartender.
// Simple rounded shapes, warm brown outlines and a few flat tones.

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

function Flower({ cx, cy, petal, center, r = 4.2 }: { cx: number; cy: number; petal: string; center: string; r?: number }) {
  return (
    <g>
      <circle cx={cx - r} cy={cy} r={r} fill={petal} stroke={INK} strokeWidth="1.8" />
      <circle cx={cx + r} cy={cy} r={r} fill={petal} stroke={INK} strokeWidth="1.8" />
      <circle cx={cx} cy={cy - r} r={r} fill={petal} stroke={INK} strokeWidth="1.8" />
      <circle cx={cx} cy={cy + r} r={r} fill={petal} stroke={INK} strokeWidth="1.8" />
      <circle cx={cx} cy={cy} r={r * 0.82} fill={center} stroke={INK} strokeWidth="1.8" />
    </g>
  );
}

export function FlairFront({ flair }: { flair: FlairId }) {
  if (flair === "shades") {
    return (
      <g>
        <path
          d="M36.4 45.6 H57.6 Q60 46.6 60 49.4 V52.8 Q60 61.4 48.2 61.4 Q38 61.4 36.8 52.8 Z"
          fill="#231a16"
          stroke="#f4b62f"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M83.6 45.6 H62.4 Q60 46.6 60 49.4 V52.8 Q60 61.4 71.8 61.4 Q82 61.4 83.2 52.8 Z"
          fill="#231a16"
          stroke="#f4b62f"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path d="M57.2 48.6 Q60 45.2 62.8 48.6" fill="none" stroke="#f4b62f" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M37 48.6 L31.4 50.2 M83 48.6 L88.6 50.2" fill="none" stroke="#f4b62f" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M41.6 50 L46.6 50 M68.4 49.8 L73.2 49.8" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      </g>
    );
  }
  if (flair === "crown") {
    return (
      <g>
        <path
          d="M36.4 30 L32.8 8.6 L46.4 18 L60 4 L73.6 18 L87.2 8.6 L83.6 30 Z"
          fill="#f4b62f"
          stroke={INK}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <rect x="35.8" y="27.6" width="48.4" height="7" rx="2.6" fill="#e29a1f" stroke={INK} strokeWidth="2.4" />
        <circle cx="60" cy="13.4" r="2.7" fill="#e6296b" stroke={INK} strokeWidth="1.6" />
        <circle cx="47.6" cy="19.4" r="2.1" fill="#2f8f84" stroke={INK} strokeWidth="1.4" />
        <circle cx="72.4" cy="19.4" r="2.1" fill="#2f8f84" stroke={INK} strokeWidth="1.4" />
        <path d="M40.6 11.2 L38.4 25.6 M79.4 11.2 L81.6 25.6" fill="none" stroke="#ffe08a" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
      </g>
    );
  }
  if (flair === "party") {
    return (
      <g>
        <path d="M43.6 21.6 L60 1.4 L76.4 21.6 Z" fill="#ff6b8a" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M49.6 15.6 L70.4 15.6 M53.6 9.8 L66.4 9.8" fill="none" stroke="#6fd6c8" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M42 21.6 H78" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="60" cy="2.6" r="3.6" fill="#ffd166" stroke={INK} strokeWidth="2" />
      </g>
    );
  }
  if (flair === "flowers") {
    return (
      <g>
        <path d="M31 31.4 Q60 21.4 89 31.4" fill="none" stroke="#3f9d63" strokeWidth="4" strokeLinecap="round" />
        <Flower cx={35} cy={29.6} petal="#ff8fa8" center="#fff3c4" />
        <Flower cx={47.4} cy={25.4} petal="#ffd166" center="#e2694b" />
        <Flower cx={60} cy={23.4} petal="#e6296b" center="#fff3c4" />
        <Flower cx={72.6} cy={25.4} petal="#7bd47d" center="#ffd166" />
        <Flower cx={85} cy={29.6} petal="#ffb3c7" center="#fff3c4" />
      </g>
    );
  }
  if (flair === "earrings") {
    return (
      <g>
        <circle cx="27.4" cy="69.8" r="4.8" fill="none" stroke={INK} strokeWidth="4.4" />
        <circle cx="27.4" cy="69.8" r="4.8" fill="none" stroke="#f4b62f" strokeWidth="2.5" />
        <circle cx="92.6" cy="69.8" r="4.8" fill="none" stroke={INK} strokeWidth="4.4" />
        <circle cx="92.6" cy="69.8" r="4.8" fill="none" stroke="#f4b62f" strokeWidth="2.5" />
        <circle cx="27.6" cy="62.4" r="2" fill="#ffe08a" stroke={INK} strokeWidth="1.4" />
        <circle cx="92.4" cy="62.4" r="2" fill="#ffe08a" stroke={INK} strokeWidth="1.4" />
      </g>
    );
  }
  return null;
}

export function FlairBack({ flair }: { flair: FlairId }) {
  if (flair !== "halo") return null;
  return (
    <>
      <circle cx="60" cy="58" r="52" fill="#fff3c4" opacity="0.24" />
      <ellipse cx="60" cy="24" rx="44" ry="16" fill="none" stroke="#ffd45c" strokeWidth="3" opacity="0.9" />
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
  const body = { fill: outfit.main, stroke: INK, strokeWidth: 2.4, strokeLinejoin: "round" as const };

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
        <path d="M49 91.4 L60 101.4 L71 91.4 L74.6 122 H45.4 Z" fill={outfit.inner} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M60 101.4 V122" fill="none" stroke={mixHex(outfit.inner, "#9a8a76", 0.35)} strokeWidth="1.2" />
        {/* Jacket lapels. */}
        <path d="M46.4 91.2 L58.8 102.4 L52.4 122 H43.4 L41.2 95.8 Z" fill={outfit.trim} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M73.6 91.2 L61.2 102.4 L67.6 122 H76.6 L78.8 95.8 Z" fill={outfit.trim} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M43.6 97.6 L52.6 104.8 M76.4 97.6 L67.4 104.8" fill="none" stroke={mixHex(outfit.trim, "#ffffff", 0.28)} strokeWidth="1.3" strokeLinecap="round" opacity="0.35" />
        {/* Shirt collar fold. */}
        <path d="M51 92.4 L60 100 L69 92.4" fill="none" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" opacity="0.85" />
        {/* Buttons. */}
        <circle cx="60" cy="108.4" r="1.8" fill={bowShade} stroke={INK} strokeWidth="1.2" />
        <circle cx="60" cy="115.2" r="1.8" fill={bowShade} stroke={INK} strokeWidth="1.2" />
        {/* Bow tie. */}
        <path d="M58.8 98.2 L48.2 93.6 Q46.6 98.2 48.2 102.8 Z" fill={bow} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M61.2 98.2 L71.8 93.6 Q73.4 98.2 71.8 102.8 Z" fill={bow} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <rect x="56.6" y="94.8" width="6.8" height="6.8" rx="2.2" fill={bowShade} stroke={INK} strokeWidth="2" />
      </g>
    );
  }

  if (outfit.kind === "vest") {
    return (
      <g>
        <path d={TORSO} {...body} />
        <path d="M80 95.6 C100 100 112 108 114.4 122 H106 C103 111 95 104 82 100 Z" fill={shade} opacity="0.24" />
        {/* White shirt front. */}
        <path d="M49 91.4 L60 101.4 L71 91.4 L74.6 122 H45.4 Z" fill={outfit.inner} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M60 101.4 V122" fill="none" stroke={mixHex(outfit.inner, "#9a8a76", 0.35)} strokeWidth="1.2" />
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
        <path d="M38 98.8 C41.4 95.8 45.2 94.2 48.2 93.4 M82 98.8 C78.6 95.8 74.8 94.2 71.8 93.4" fill="none" stroke={light} strokeWidth="1.6" strokeLinecap="round" opacity="0.45" />
        <path d="M51 92.4 L60 100 L69 92.4" fill="none" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" opacity="0.85" />
        <circle cx="60" cy="107" r="1.8" fill={outfit.accentColor} stroke={INK} strokeWidth="1.2" />
        <circle cx="60" cy="114" r="1.8" fill={outfit.accentColor} stroke={INK} strokeWidth="1.2" />
      </g>
    );
  }

  if (outfit.kind === "tee") {
    return (
      <g>
        <path d={TORSO} {...body} />
        <path d="M80 95.6 C98 100 110 108 113 120" fill="none" stroke={shade} strokeWidth="2.2" strokeLinecap="round" opacity="0.35" />
        <path d="M47.6 90.6 C51.6 99.4 68.4 99.4 72.4 90.6" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M49 91.2 C52.8 97.8 67.2 97.8 71 91.2" fill="none" stroke={outfit.inner} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M29.6 101 C26.8 108 26.4 115 27.6 122 M90.4 101 C93.2 108 93.6 115 92.4 122" fill="none" stroke={outfit.trim} strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  }

  if (outfit.kind === "hoodie") {
    return (
      <g>
        <path d={TORSO} {...body} />
        <path d="M80 95.6 C98 100 110 108 113 120" fill="none" stroke={shade} strokeWidth="2.2" strokeLinecap="round" opacity="0.35" />
        <path
          d="M36.4 95.2 C39 83.8 50.6 82.6 60 91 C69.4 82.6 81 83.8 83.6 95.2 C78.4 102 69 97 60 99.4 C51 97 41.6 102 36.4 95.2 Z"
          fill={outfit.inner}
          stroke={INK}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path d="M54 99.6 V111.4 M66 99.6 V111.4" fill="none" stroke={outfit.accentColor} strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="54" cy="114" r="2" fill={outfit.accentColor} stroke={INK} strokeWidth="1.2" />
        <circle cx="66" cy="114" r="2" fill={outfit.accentColor} stroke={INK} strokeWidth="1.2" />
        <path d="M43.6 114.2 H76.4 L79.2 122 H40.8 Z" fill={outfit.inner} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M29.6 101 C26.8 108 26.4 115 27.6 122 M90.4 101 C93.2 108 93.6 115 92.4 122" fill="none" stroke={outfit.trim} strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  }

  if (outfit.kind === "denim") {
    return (
      <g>
        <path d={TORSO} {...body} />
        <path d="M49 91.4 L60 100.6 L71 91.4 L73.6 122 H46.4 Z" fill={outfit.inner} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M45.6 91.2 L58.2 101 L51.4 122 H41.6 L38.8 96 Z" fill={outfit.trim} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M74.4 91.2 L61.8 101 L68.6 122 H78.4 L81.2 96 Z" fill={outfit.trim} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M60.6 101 V122 M54.6 107.6 H58.6 M65.4 107.6 H61.4" fill="none" stroke={shade} strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="60.2" cy="105" r="1.7" fill="#f4f6f8" stroke={INK} strokeWidth="1.2" />
        <circle cx="60.2" cy="112.2" r="1.7" fill="#f4f6f8" stroke={INK} strokeWidth="1.2" />
        <circle cx="60.2" cy="119.4" r="1.7" fill="#f4f6f8" stroke={INK} strokeWidth="1.2" />
        <path d="M41 104 L46.4 112 M79 104 L73.6 112" fill="none" stroke={outfit.accentColor} strokeWidth="1.6" strokeLinecap="round" strokeDasharray="3 3.4" />
      </g>
    );
  }

  // Bar apron over a dark work shirt.
  return (
    <g>
      <path d={TORSO} {...body} />
      <path d="M80 95.6 C98 100 110 108 113 120" fill="none" stroke={shade} strokeWidth="2.2" strokeLinecap="round" opacity="0.4" />
      <path d="M51 92.4 L60 100 L69 92.4" fill="none" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" opacity="0.85" />
      {/* Apron straps and bib. */}
      <path d="M53 98.2 L49.6 88.8 M67 98.2 L70.4 88.8" fill="none" stroke={outfit.trim} strokeWidth="3.8" strokeLinecap="round" />
      <path d="M44.6 99.4 H75.4 V122 H44.6 Z" fill={outfit.inner} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M55.4 107.6 H64.6 V117 H55.4 Z" fill="none" stroke={outfit.trim} strokeWidth="2" strokeLinejoin="round" />
      <path d="M60 99.6 V107.6" fill="none" stroke={outfit.trim} strokeWidth="2" />
    </g>
  );
}
