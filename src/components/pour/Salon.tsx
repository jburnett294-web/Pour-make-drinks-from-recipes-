import { strands } from "./strandArt";
import { useId } from "react";
import { type BartenderLook, hairColorFor, originalHairTone } from "@/lib/bartender";
import { faceGeometry } from "./StudioArt";
import { mixHex } from "./bartenderHairCore";
import { frames } from "./salonFrames";
const ink = "#100908";

// Small parts of the original models' ears are visible through loose locks
// on the sheet. Keep those areas in shadow and expose the avatar's own ears.
const earCover: Partial<Record<BartenderLook["hair"], [number, number, number, number][]>> = {
  "sleek-straight": [
    [534, 171, 5, 9],
    [458, 171, 5, 9],
    [529, 189, 4, 7],
    [463, 187, 4, 7],
  ],
  "curly-cascade": [
    [351, 175, 6, 11],
    [277, 174, 5, 10],
  ],
  "messy-bun": [
    [641, 178, 6, 11],
    [717, 178, 6, 11],
  ],
  "high-ponytail": [[894, 178, 7, 10]],
  "half-up-bun": [
    [1082, 175, 6, 10],
    [1009, 176, 6, 11],
  ],
  "braided-crown": [
    [1191, 174, 5, 9],
    [1270, 173, 5, 9],
  ],
  "side-braid": [[90, 391, 7, 13]],
  "double-buns": [
    [274, 391, 6, 12],
    [353, 391, 6, 12],
  ],
  "curtain-bangs": [
    [459, 389, 7, 13],
    [535, 389, 7, 13],
  ],
  "layered-cut": [
    [644, 388, 7, 12],
    [718, 388, 8, 14],
  ],
  "short-bob": [
    [900, 391, 8, 13],
    [825, 391, 7, 12],
  ],
  "long-flow": [
    [905, 872, 8, 12],
    [827, 872, 7, 13],
  ],
};
const maxWidth: Partial<Record<BartenderLook["hair"], number>> = {
  "curly-cascade": 0.744,
  "high-ponytail": 0.701,
  "long-waves": 0.747,
  "half-up-bun": 0.738,
  "curtain-bangs": 0.772,
};
// Extend under the face so the jaw and temple sliders cannot expose the background.
const linings = {
  crop: "M31 58Q24 21 60 21Q96 21 89 58Q60 42 31 58Z",
  pixie:
    "M26 55Q23 22 60 22Q97 22 94 55Q95 65 90 68L92 66Q90 72 80 72L74 73H46L40 72Q30 72 28 66L30 68Q25 65 26 55Z",
  tied: "M29 59Q27 22 60 22Q93 22 91 59Q60 48 29 59Z",
  updo: "M22 69Q14 22 60 22Q93 22 91 59L82 67L43 78Q37 81 22 69Z",
  drape: "M60 18C12 18 29 63 21 94L37 108L60 103L83 108L99 94C91 63 108 18 60 18Z",
  bob: "M60 20Q24 21 24 78Q31 90 52 89L60 85L68 89Q89 90 96 78Q96 21 60 20Z",
  braid: "M60 22Q20 23 25 70L40 89L71 75Q95 74 91 53Q89 19 60 22Z",
  pony: "M60 21Q24 20 29 58L40 61Q63 78 91 82L100 70Q102 38 85 28Z",
  flow: "M60 21C17 21 39 78 26 91L40 98L60 95L80 98L94 91C81 78 103 21 60 21Z",
};

// Preserve the ink and reflected light when coloring the painted tonal layers.
function dye(color: string, weight: number) {
  return weight < 1
    ? mixHex(ink, color, Math.max(0, (weight - 0.17) / 0.83))
    : mixHex(color, "#ffe3c6", Math.min(0.78, (weight - 1) * 0.5));
}

export function Salon({ look, back }: { look: BartenderLook; back: boolean }) {
  const id = "hair" + useId().replace(/\W/g, "");
  const { x, y, top, width, outline, mask, bands, back: kind } = frames[look.hair];
  const w = faceGeometry(look).templeWidth;
  const ratio = 1 + (w - 26) * 0.028;
  const native = look.hairTone === originalHairTone(look.hair);
  const color = hairColorFor(look);
  const shade = native
    ? look.hair === "beach-waves"
      ? "#794829"
      : "#281612"
    : mixHex(color, ink, 0.52);
  const around = `translate(60 0) scale(${ratio} 1) translate(-60 0)`;
  if (back)
    return (
      <g data-hair-layer="back" transform={around}>
        {look.hair === "pixie-cut" && (
          <path
            d="M28 53Q24 67 34 73L31 72Q34 78 39 78L37 80Q45 82 49 76H71Q75 82 83 80L81 78Q86 78 89 72L86 73Q96 67 92 53Z"
            fill={shade}
            stroke={ink}
            strokeLinejoin="round"
            strokeWidth="1.12"
          />
        )}
        <path
          d={linings[kind]}
          stroke={ink}
          fill={shade}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </g>
    );

  // Fit the entire cut as one drawing so its layers stay aligned.
  const anchor = top > 50 ? 37 : top >= 45 ? 34 : 33;
  const height = Math.min(look.hair === "side-braid" ? 0.81 : 0.772, (anchor - 3.4) / top);
  const sx = Math.min(maxWidth[look.hair] ?? 0.86, width * ratio);
  const detail = strands[look.hair];
  const draw = <use href={"#" + id} transform={`translate(60 ${anchor}) scale(${sx} ${height})`} />;
  return (
    <g data-hair-layer="front" data-style={look.hair}>
      <defs>
        <radialGradient
          id={id + "light"}
          gradientUnits="userSpaceOnUse"
          cx="-16"
          cy="-23"
          r="56"
          gradientTransform="translate(0 -9) scale(1 .62)"
        >
          <stop stopColor="#ffcca0" stopOpacity=".15" />
          <stop offset=".75" stopColor="#ffc892" stopOpacity=".04" />
          <stop offset="1" stopColor="#fed5ae" stopOpacity="0" />
        </radialGradient>
        <clipPath id={id + "shape"}>
          <path d={outline} clipRule="evenodd" />
        </clipPath>
        <clipPath id={id + "fringe"}>
          <path
            d="M0 0H120V94H101L96 60Q91 52 85 56L82 62H38L35 56Q29 52 24 60L19 94H0Z"
            transform={around}
          />
        </clipPath>
        <g id={id}>
          {look.hair === "spiky-hair" && <path d="M1 -39L5 -45.6L10 -43L13 -39Z" fill={ink} />}
          <path
            d={outline}
            fill={ink}
            fillRule="evenodd"
            stroke={ink}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <g clipPath={"url(#" + id + "shape)"}>
            {bands.map(({ fill, weight, d }, i) => (
              <path key={i} d={d} fillRule="evenodd" fill={native ? fill : dye(color, weight)} />
            ))}
            {mask && <path d={mask} strokeWidth="1" stroke={ink} fill={mixHex(shade, ink, 0.66)} />}
            {earCover[look.hair]?.map(([u, v, rx, ry], i) => (
              <g
                key={i}
                transform={`translate(${u - x} ${v - y}) scale(${((u < x ? -1 : 1) * rx) / 6} ${ry / 10})`}
              >
                <path
                  d="M-6 -21C-2 -15 8 -18 8 1Q7 10 -5 20Q-10 5 -6 -21"
                  fill={mixHex(shade, ink, 0.56)}
                />
                <path
                  d="M-6 -21Q7 -9 2 8L7 -4Q9 6 -6 21M-6 -10Q-3 -4 -6 11"
                  stroke={ink}
                  strokeWidth="1.6"
                  fill="none"
                  strokeLinecap="round"
                />
                <path d="M-4 -17Q3 -11 1 1Q1 -6 -4 -11Q0 -1 -3 9Z" fill={shade} />
              </g>
            ))}
            <path d={outline} fill={"url(#" + id + "light)"} />{" "}
            <g fillRule="nonzero">
              <path d={detail.dark} fill="#0b0609" opacity=".76" />
              <path
                d={detail.gold}
                fill={native ? "#fdb77d" : mixHex(color, "#ffe7be", 0.6)}
                opacity=".37"
              />
              <path d={detail.glint} fill="#fff0cf" opacity=".54" />
            </g>
          </g>
          <path d={outline} fill="none" stroke={ink} strokeWidth="1.35" strokeLinejoin="round" />
        </g>
      </defs>
      {(kind === "crop" || kind === "tied" || kind === "pixie") && (
        <g transform={around} stroke={ink} strokeWidth=".75" fill={shade} strokeLinejoin="round">
          <path d="M30 43Q30 53 34.5 58Q34 49 38 40L33 34Z M90 43Q90 53 85.5 58Q86 49 82 40L87 34Z" />
        </g>
      )}
      {look.hair === "high-bun" && (
        <g transform={around}>
          {[false, true].map((right) => (
            <g key={String(right)} transform={right ? "translate(120 0) scale(-1 1)" : undefined}>
              <path
                d="M36 52C33 63 34 67 32 72C28 80 39 80 34 88Q31 92 34 94C32 90 42 85 36 79C29 72 40 69 36 52Z"
                fill={shade}
                stroke={ink}
                strokeLinejoin="round"
                strokeWidth=".9"
              />
            </g>
          ))}
        </g>
      )}
      {look.hair === "elegant-updo" && (
        <g>
          <path
            d="M88 40C96 52 97 63 90 73Q95 64 91 54Z"
            fill={shade}
            transform={around}
            stroke={ink}
            strokeWidth=".9"
          />
          <path
            d="M31 43Q29 53 36 64Q42 72 39 79Q36 85 42 90C39 84 43 79 43 74Q43 70 39 63Q34 55 38 42Z"
            fill={shade}
            stroke={ink}
            strokeWidth=".8"
            transform={around}
          />
        </g>
      )}
      {look.hair === "sleek-straight" && (
        <g transform={around}>
          <path
            d="M25 67L11 129Q17 124 19 120L18 126L27 114L28 121L41 107L40 67M95 67L109 129Q103 122 102 115L102 122L96 114L95 119L79 109L80 67"
            fill={mixHex(shade, ink, 0.67)}
            stroke={ink}
            strokeWidth="1.15"
          />
        </g>
      )}
      <g
        clipPath={
          kind === "pixie" || look.hair === "man-bun" ? "url(#" + id + "fringe)" : undefined
        }
      >
        {draw}
      </g>
      {look.hair === "man-bun" && (
        <g transform={around}>
          {[false, true].map((right) => (
            <g key={String(right)} transform={right ? "translate(120 0) scale(-1 1)" : undefined}>
              <path
                d="M29 49Q21 61 28 72L27 65L32 75L30 66Q25 61 29 49Z"
                fill={shade}
                stroke={ink}
                strokeWidth=".96"
              />
            </g>
          ))}
        </g>
      )}
    </g>
  );
}
