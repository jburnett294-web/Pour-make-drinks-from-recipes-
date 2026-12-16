// Clean flat cartoon outfits, facial hair and flair for the Pour bartender.
// Simple rounded shapes, warm brown outlines and a few flat tones.

import type { BartenderOutfit, FacialHairId, FlairId } from "@/lib/bartender";

import { INK } from "./bartenderFace";
import { mixHex, type HairColors } from "./bartenderHair";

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

function moustache(hair: HairColors, y = 67.2) {
  const dy = (y - 67.2).toFixed(1);
  return (
    <g transform={`translate(0 ${dy})`}>
      <path
        d="M47.6 67.2 Q53 63.4 60 66.2 Q67 63.4 72.4 67.2 Q66.6 70.2 60 68.4 Q53.4 70.2 47.6 67.2 Z"
        fill={hair.base}
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M51.4 66.2 Q54.8 65.4 58 66.6" fill="none" stroke={hair.light} strokeWidth="1.4" strokeLinecap="round" opacity="0.85" />
    </g>
  );
}

export function FacialHairFront({ style, hair }: { style: FacialHairId; hair: HairColors }) {
  if (style === "none") return null;
  const shape = {
    fill: hair.base,
    stroke: INK,
    strokeWidth: 2.1,
    strokeLinejoin: "round" as const,
    strokeLinecap: "round" as const,
  };
  const light = { fill: "none", stroke: hair.light, strokeLinecap: "round" as const, opacity: 0.85 };
  const dark = { fill: "none", stroke: hair.deep, strokeLinecap: "round" as const, opacity: 0.55 };

  if (style === "stubble") {
    return (
      <g>
        <path
          d="M33.6 58 C34.6 73.6 44 86.4 60 86.8 C76 86.4 85.4 73.6 86.4 58 C81.4 70.6 71.4 76.6 60 76.6 C48.6 76.6 38.6 70.6 33.6 58 Z"
          fill={hair.base}
          opacity="0.2"
        />
        <g fill={hair.base} opacity="0.42">
          {[
            [47, 78.6], [50.4, 81.8], [54.2, 83.4], [58, 84.4], [62, 84.4], [65.8, 83.4], [69.4, 81.8], [72.8, 78.8],
            [51.6, 77.2], [55.4, 79.2], [59.4, 80.4], [63.4, 79.2], [67.4, 77.4],
            [78.8, 69.6], [81.2, 65.2], [41.2, 69.6], [38.8, 65.2],
          ].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="0.6" />
          ))}
        </g>
      </g>
    );
  }
  if (style === "sideburns") {
    return (
      <g {...shape}>
        <path d="M32.4 48 C31.2 53.6 31.6 59.6 33.6 64 C35.4 61.8 36.8 60 38.6 59.2 C37.2 55 36.4 51.4 36.4 48 Z" />
        <path d="M87.6 48 C88.8 53.6 88.4 59.6 86.4 64 C84.6 61.8 83.2 60 81.4 59.2 C82.8 55 83.6 51.4 83.6 48 Z" />
      </g>
    );
  }
  if (style === "moustache") return <g>{moustache(hair)}</g>;
  if (style === "handlebar") {
    return (
      <g>
        <path
          d="M60 65.8 C54 62.4 46.4 62.6 42.6 66.2 C39.4 69.2 37.4 72.6 39.6 74 C42 75 43.6 71.8 46 70.2 C51 68.4 56 69 60 71.2 C64 69 69 68.4 74 70.2 C76.4 71.8 78 75 80.4 74 C82.6 72.6 80.6 69.2 77.4 66.2 C73.6 62.6 66 62.4 60 65.8 Z"
          {...shape}
          strokeWidth="2.2"
        />
        <path d="M49.4 65 Q55 64.2 59.6 66.8 M70.6 65 Q65 64.2 60.4 66.8" {...light} strokeWidth="1.4" />
      </g>
    );
  }
  if (style === "pencil") {
    return (
      <g>
        <path
          d="M48 67.8 Q54 66.2 60 67.4 Q66 66.2 72 67.8 Q66 69.2 60 68.6 Q54 69.2 48 67.8 Z"
          {...shape}
          strokeWidth="1.5"
        />
        <path d="M51.4 67.6 Q54.8 67 58 67.6" {...light} strokeWidth="1" />
      </g>
    );
  }
  if (style === "walrus") {
    return (
      <g>
        <path
          d="M60 65 C53 62.4 45.6 64.6 43 69.4 C41.6 73.4 43.6 76.6 47.8 75.6 C52.6 74.4 56.6 71.8 60 70.6 C63.4 71.8 67.4 74.4 72.2 75.6 C76.4 76.6 78.4 73.4 77 69.4 C74.4 64.6 67 62.4 60 65 Z"
          {...shape}
          strokeWidth="2.3"
        />
        <path d="M49 66 Q54 65.2 58.6 67.4 M71 66 Q66 65.2 61.4 67.4" {...light} strokeWidth="1.4" />
      </g>
    );
  }
  if (style === "goatee" || style === "circle" || style === "van-dyke") {
    const chin =
      style === "van-dyke"
        ? "M53.8 81 Q60 78.4 66.2 81 C67.6 87.4 64.8 94 60 97 C55.2 94 52.4 87.4 53.8 81 Z"
        : style === "circle"
          ? "M49.6 80 Q60 76.4 70.4 80 C72.8 85.6 67.2 89.4 60 89.4 C52.8 89.4 47.2 85.6 49.6 80 Z"
          : "M53 81 Q60 78.4 67 81 Q68 86.4 60 89.2 Q52 86.4 53 81 Z";
    return (
      <g>
        {style === "circle" ? (
          <>
            <path d="M48.2 71.8 Q47.8 76.4 50 80.8 L53.4 80 Q51.8 76.2 52 72.4 Z" {...shape} strokeWidth="1.8" />
            <path d="M71.8 71.8 Q72.2 76.4 70 80.8 L66.6 80 Q68.2 76.2 68 72.4 Z" {...shape} strokeWidth="1.8" />
          </>
        ) : null}
        {moustache(hair, 67)}
        <path d={chin} {...shape} />
        <path d="M56.4 84 Q58 86.4 57.8 87.6 M63.6 84 Q62 86.4 62.2 87.6" {...light} strokeWidth="1.3" />
      </g>
    );
  }
  if (style === "soul-patch") {
    return (
      <g>
        <path d="M56.6 81.4 Q60 79.8 63.4 81.4 Q63.4 85.8 60 87.6 Q56.6 85.8 56.6 81.4 Z" {...shape} strokeWidth="1.8" />
        <path d="M58.6 82 Q59.6 83.4 59.4 85.6" {...light} strokeWidth="1" />
      </g>
    );
  }
  if (style === "chin-strap") {
    return (
      <g>
        <path
          d="M35.8 55 C36.8 71.6 46 86 60 86.2 C74 86 83.2 71.6 84.2 55 L81.2 55 C79.8 68.6 71 80.6 60 80.8 C49 80.6 40.2 68.6 38.8 55 Z"
          {...shape}
        />
        <path d="M38.4 53 L36.4 63.6 L40.8 65 L41 54.6 Z M81.6 53 L83.6 63.6 L79.2 65 L79 54.6 Z" {...shape} />
        <path d="M53 83.8 Q60 81.4 67 83.8 Q65 88.4 60 89.4 Q55 88.4 53 83.8 Z" {...shape} />
        {moustache(hair, 67)}
        <path d="M42 67.6 Q45 75.6 52 79 M78 67.6 Q75 75.6 68 79" {...light} strokeWidth="1.3" />
      </g>
    );
  }
  if (style === "mutton-chops") {
    return (
      <g>
        <path
          d="M33.6 47 C29.6 56 31.2 69.6 40.8 81.4 C43.8 84.8 48 82.2 46.2 78.4 C40 69.6 38.6 57.6 38.2 48 Z"
          {...shape}
          strokeWidth="2.2"
        />
        <path
          d="M86.4 47 C90.4 56 88.8 69.6 79.2 81.4 C76.2 84.8 72 82.2 73.8 78.4 C80 69.6 81.4 57.6 81.8 48 Z"
          {...shape}
          strokeWidth="2.2"
        />
        <path d="M34.8 54 C34.8 61.6 37.2 69.4 42.6 75.4 M85.2 54 C85.2 61.6 82.8 69.4 77.4 75.4" {...light} strokeWidth="1.4" />
      </g>
    );
  }
  if (style === "long-beard") {
    return (
      <g>
        <path
          d="M35.8 52 C33.8 68 35.8 85.4 42 97.4 C47 105.4 54 108.4 60 108.4 C66 108.4 73 105.4 78 97.4 C84.2 85.4 86.2 68 84.2 52 C80.8 64 76 68.6 72 69.2 C68 66.6 64 65.6 60 65.6 C56 65.6 52 66.6 48 69.2 C44 68.6 39.2 64 35.8 52 Z"
          {...shape}
          strokeWidth="2.6"
        />
        <path
          d="M43 75.6 Q42 87.6 47.6 96.4 M50.6 80.6 Q50 91.6 54.4 101.4 M58.6 82.6 V104.4 M66 81.6 Q66.4 92.6 63 102.4 M74.6 77.6 Q75.6 88.6 70.6 97.4"
          {...light}
          strokeWidth="1.5"
        />
        {moustache(hair, 67)}
      </g>
    );
  }
  // Full beard.
  return (
    <g>
      <path
        d="M35.8 53 C34.8 69.6 44 87.2 60 87.6 C76 87.2 85.2 69.6 84.2 53 C81.8 63.6 76 68 72 68.8 C68 66.2 64 65.2 60 65.2 C56 65.2 52 66.2 48 68.8 C44 68 38.2 63.6 35.8 53 Z"
        {...shape}
        strokeWidth="2.6"
      />
      <path
        d="M42 71.4 Q41 79.4 46 84.4 M50 74.4 Q49.6 81.4 53.6 85.8 M60 75.4 V86.4 M70 74.4 Q70.6 81.4 66.4 85.8 M78 71.4 Q79 79.4 74 84.4"
        {...light}
        strokeWidth="1.5"
      />
      {moustache(hair, 67)}
    </g>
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
