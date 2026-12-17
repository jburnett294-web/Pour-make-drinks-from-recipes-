// Front layer of female hairstyles: ponytail, top bun, low bun, double braids,
// space buns and afro. Chunky rounded shapes with clean highlights.

import type { HairStyleId } from "@/lib/bartender";

import { Coil, CurlPuff, HAIR_INK, Shine, type HairColors } from "./bartenderHairCore";

const MIRROR = "translate(120 0) scale(-1 1)";
const TIE = "#dd8e63";
const TIE_SHADE = "#b5653f";

export function HairFrontFemaleB({ style, hair }: { style: HairStyleId; hair: HairColors }) {
  const base = {
    fill: hair.base,
    stroke: HAIR_INK,
    strokeWidth: 2.4,
    strokeLinejoin: "round" as const,
    strokeLinecap: "round" as const,
  };
  const highlight = {
    fill: "none",
    stroke: hair.light,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  const ink = {
    fill: "none",
    stroke: HAIR_INK,
    strokeLinecap: "round" as const,
    opacity: 0.45,
  };
  const deep = {
    fill: "none",
    stroke: hair.deep,
    strokeLinecap: "round" as const,
    opacity: 0.6,
  };

  if (style === "ponytail") {
    const capHalf = (
      <g>
        <path
          d="M60 11 C44.6 11 33.4 22 32 41 C31.8 48 32.4 53 33.6 57.6 C34.2 51.6 35.6 46.4 38.6 42.4 C42.6 37.6 50.4 34.8 59 34.6 L60 32.8 Z"
          {...base}
        />
        <path d="M52 15.8 C43.6 18.8 37.4 25.8 35.2 35.4" {...highlight} strokeWidth="2.2" opacity="0.95" />
        <path d="M54 21.6 C46.6 25 41 31 37.8 39" {...ink} strokeWidth="1.6" />
      </g>
    );
    const wisp = (
      <g>
        <path
          d="M33.8 42 C31 49 31.6 56 35.4 61.6 C37 56.6 36.2 50 37.6 45.4 Z"
          {...base}
          strokeWidth="2.2"
        />
        <path d="M34.6 47 C33.8 51 34.4 54.6 35.6 57.6" {...highlight} strokeWidth="1.7" opacity="0.85" />
      </g>
    );
    return (
      <g>
        {capHalf}
        <g transform={MIRROR}>{capHalf}</g>
        <path d="M60 12.4 V31" {...ink} strokeWidth="1.9" opacity="0.55" />
        {wisp}
        <g transform={MIRROR}>{wisp}</g>
        <g transform="rotate(36 79.6 23)">
          <rect x="73.4" y="17.2" width="12.4" height="10.4" rx="5" fill={TIE} stroke={HAIR_INK} strokeWidth="2.3" />
          <path
            d="M76.8 20.2 Q79.6 22.4 82.4 20 M76.6 25.4 Q79.6 23.4 82.6 25.6"
            fill="none"
            stroke={TIE_SHADE}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
      </g>
    );
  }

  if (style === "bun") {
    const capHalf = (
      <g>
        <path
          d="M60 24 C53 19 43 20 36 28.4 C31.4 35 30.6 45 32 55 C33.4 47.6 36.2 41.8 41 38.2 C46.6 34.6 53.4 33.4 60 33.8 Z"
          {...base}
        />
        <path d="M53 21.6 C44 22.8 37 28.4 34.2 37" {...highlight} strokeWidth="2.4" opacity="0.95" />
        <path d="M55 27.6 C48 28.8 42.4 33.4 38.6 40.4" {...ink} strokeWidth="1.6" />
      </g>
    );
    const tendril = (
      <g>
        <path
          d="M33 39 C28.6 46 28.2 55 32 62 C35.6 67 34.6 72 30 73.6 C37.4 76 43.4 69 40 61.6 C36.8 55 37.8 46.6 39.4 41.6 Z"
          {...base}
          strokeWidth="2.2"
        />
        <path d="M32.4 44 C30.4 49.6 30.8 55.4 33.2 60" {...highlight} strokeWidth="1.9" opacity="0.9" />
        <path d="M35.8 45.8 C34.4 51.6 35.4 57 37.8 61" {...ink} strokeWidth="1.5" />
      </g>
    );
    return (
      <g>
        {/* Top knot bun. */}
        <path
          d="M46.6 15.6 C43 9.6 50.6 2.6 60 2.6 C69.4 2.6 77 9.6 73.4 16.4 C74.6 22.6 68.2 27.2 60 26.4 C51.8 27.2 45.4 22.6 46.6 15.6 Z"
          {...base}
          strokeWidth="2.4"
        />
        <path
          d="M51 13.4 C51 8.4 55.4 5 60.4 5.6 M66 8.4 C70.4 10.6 71.6 15.6 69 19.6"
          {...highlight}
          strokeWidth="2.4"
          opacity="0.95"
        />
        <path
          d="M55 19.6 C52.6 16 54.6 11.4 59.2 10.6 C63 10 66.4 12.4 66.4 15.8 C66.4 18.6 63.6 20.2 61 19"
          {...deep}
          strokeWidth="1.9"
        />
        {capHalf}
        <g transform={MIRROR}>{capHalf}</g>
        <path d="M60 25.4 V33.4" {...ink} strokeWidth="1.9" opacity="0.55" />
        {/* Scrunchie at the base of the bun. */}
        <path
          d="M48.8 23.6 Q60 29 71.2 23.6 L70.4 27.4 Q60 32.8 49.6 27.4 Z"
          fill={TIE}
          stroke={HAIR_INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M52 25.6 Q60 29.4 68 25.6"
          fill="none"
          stroke={TIE_SHADE}
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.8"
        />
        {tendril}
        <g transform={MIRROR}>{tendril}</g>
      </g>
    );
  }

  if (style === "low-bun") {
    return (
      <g>
        <path
          d="M60 12.6 C43 12.6 30.2 24 28.6 43.4 C28 49 28.4 53.4 29.6 57.4 C30.8 51 33.8 45.4 38.2 41.2 C44.4 36.8 52.4 34.8 60.4 34.4 C67 34.4 73.4 35.4 78.6 37.8 C81.6 42 83.4 48 84.6 55.6 C86.4 49.6 86.2 43 84.4 37 C80.4 23.4 71.8 12.6 60 12.6 Z"
          {...base}
        />
        <path d="M43.4 15.8 C41.8 21 42.2 27 45.2 31.6" {...ink} strokeWidth="2" opacity="0.66" />
        <path d="M48 20.4 C57 15.8 69 16.6 77.4 23.4" {...highlight} strokeWidth="2.3" opacity="0.95" />
        <path d="M44 27 C52 23.6 63.6 24 74 27.6" {...highlight} strokeWidth="2.1" opacity="0.62" />
        <path d="M33.4 45 C31.4 50 31.8 54.6 33 57.4" {...highlight} strokeWidth="1.8" opacity="0.8" />
        <path
          d="M50 26.6 C58 23 67 23 75 26 M82.4 32 C83.8 38 83.8 45 82.6 51"
          {...ink}
          strokeWidth="1.6"
          opacity="0.45"
        />
        <path
          d="M32.6 43.4 C29 50.6 29.4 58.6 33 64.6 C36 69.6 34 74 29.4 75 C37 78.4 43.4 71.4 40 63 C37 56 38.4 48 41 42.8 Z"
          {...base}
          strokeWidth="2.2"
        />
        <path d="M33 47 C31.2 52.6 32 58 34.4 62.4" {...highlight} strokeWidth="1.9" opacity="0.9" />
        <path d="M36.4 44 C34.8 50 35.6 56 38 61" {...ink} strokeWidth="1.5" />
      </g>
    );
  }

  if (style === "braids") {
    const halfCap = (
      <g>
        <path
          d="M60 10.6 C45 10.6 32.8 19.4 29.4 39.6 C28.2 46 29 52 31 56.6 C32.4 50 35 44.6 39.4 40.8 C44.6 36.8 52 34.4 60 34.4 Z"
          {...base}
        />
        <path
          d="M55.6 15.6 C46.6 18.8 39.6 26 35.6 36.4"
          {...ink}
          strokeWidth="1.6"
          opacity="0.4"
        />
      </g>
    );
    type Plait = [number, number, number, number, number];
    const innerRow: Plait[] = [
      [54.8, 18, 5.9, 4, -24],
      [47, 19.8, 6, 4.1, -38],
      [39.8, 23.6, 6, 4.2, -52],
      [34, 29.2, 5.8, 4.1, -66],
      [30.2, 36.2, 5.6, 4, -80],
    ];
    const outerRow: Plait[] = [
      [56.4, 11.2, 5.8, 4, -16],
      [48.4, 12.6, 6, 4.2, -30],
      [40.8, 16.2, 6.2, 4.4, -46],
      [34.2, 21.8, 6.2, 4.5, -60],
      [29.4, 29.2, 6, 4.4, -74],
      [27, 37.4, 5.8, 4.2, -88],
    ];
    const plait = ([cx, cy, rx, ry, rot]: Plait, idx: number) => (
      <g key={`${cx}-${cy}`} transform={`rotate(${rot} ${cx} ${cy})`}>
        <ellipse
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          fill={idx % 2 === 0 ? hair.base : hair.shade}
          stroke={HAIR_INK}
          strokeWidth="2.4"
        />
        <path
          d={`M${(cx - rx * 0.58).toFixed(2)} ${(cy - ry * 0.08).toFixed(2)} Q${(cx - rx * 0.1).toFixed(2)} ${(cy - ry * 1.02).toFixed(2)} ${(cx + rx * 0.52).toFixed(2)} ${(cy - ry * 0.34).toFixed(2)}`}
          fill="none"
          stroke={hair.light}
          strokeWidth="2.1"
          strokeLinecap="round"
          opacity="0.95"
        />
        <path
          d={`M${(cx - rx * 0.5).toFixed(2)} ${(cy - ry * 0.04).toFixed(2)} Q${(cx - rx * 0.08).toFixed(2)} ${(cy - ry * 0.84).toFixed(2)} ${(cx + rx * 0.44).toFixed(2)} ${(cy - ry * 0.3).toFixed(2)}`}
          fill="none"
          stroke={hair.glow}
          strokeWidth="0.85"
          strokeLinecap="round"
          opacity="0.9"
        />
        <path
          d={`M${(cx - rx * 0.52).toFixed(2)} ${(cy + ry * 0.42).toFixed(2)} Q${cx} ${(cy + ry * 0.98).toFixed(2)} ${(cx + rx * 0.52).toFixed(2)} ${(cy + ry * 0.34).toFixed(2)}`}
          fill="none"
          stroke={hair.deep}
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.5"
        />
      </g>
    );
    const braid = (
      <g>
        {innerRow.map(plait)}
        {outerRow.map(plait)}
      </g>
    );
    const tendril = (
      <g transform="translate(-2 0)">
        <path
          d="M31.6 39.6 C26.6 46.8 25.6 55.2 29.2 62 C32.4 68.2 30.8 75.4 25.6 78.4 C32.6 82 38 74.6 34.6 66.4 C31.6 59.4 32.8 50.6 36.8 43.6 Z"
          {...base}
          strokeWidth="2.5"
        />
        <Shine
          d="M32 44.4 C28.8 49.8 28.6 55.8 31.4 60.8 C33.2 64.6 32.6 68.8 30.4 71.6"
          hair={hair}
          width={1.9}
          opacity={0.9}
        />
        <path
          d="M31.8 48.6 C30 53.4 30.6 58 33 62 M32.4 70.4 C31.6 73.6 30.6 76 28.8 77.6"
          {...deep}
          strokeWidth="1.4"
          opacity="0.5"
        />
      </g>
    );
    return (
      <g>
        {halfCap}
        <g transform={MIRROR}>{halfCap}</g>
        {braid}
        <g transform={MIRROR}>{braid}</g>
        <path d="M60 11 V34.2" {...ink} strokeWidth="2" opacity="0.55" />
        <Shine d="M57.6 15.4 C56.6 21 56.8 27.4 58.2 32.6" hair={hair} width={1.4} opacity={0.55} />
        {tendril}
        <g transform={MIRROR}>{tendril}</g>
      </g>
    );
  }

  if (style === "twin-braids") {
    const capHalf = (
      <g>
        <path
          d="M60 11 C44.6 11 33.4 22 32 41 C31.8 47.4 32.4 52.4 33.6 56.8 C34.2 51 35.6 46 38.6 42 C42.6 37.4 50.4 34.6 59 34.4 L60 32.6 Z"
          {...base}
        />
        <Shine d="M52 15.8 C43.6 18.8 37.4 25.8 35.2 35.2" hair={hair} width={2.3} />
        <path d="M54 21.4 C46.6 24.8 41 30.6 37.8 38.6" {...ink} strokeWidth="1.6" />
      </g>
    );
    const segments: [number, number, number][] = [
      [32.8, 61.6, -20],
      [29.6, 69, 20],
      [32, 76.4, -20],
      [29.8, 83.6, 20],
      [32, 90.6, -20],
    ];
    const braid = (
      <g>
        {segments.map(([cx, cy, rot], index) => (
          <g key={index} transform={`rotate(${rot} ${cx} ${cy})`}>
            <ellipse cx={cx} cy={cy} rx="6.6" ry="5.9" fill={hair.base} stroke={HAIR_INK} strokeWidth="2.4" />
            <path
              d={`M${cx - 3.8} ${cy + 0.4} Q${cx - 2} ${cy - 3.4} ${cx + 2.8} ${cy - 2.8}`}
              fill="none"
              stroke={hair.light}
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.95"
            />
            <path
              d={`M${cx + 3.6} ${cy - 1.4} Q${cx + 1.6} ${cy + 2.6} ${cx - 2.8} ${cy + 2.6}`}
              fill="none"
              stroke={hair.deep}
              strokeWidth="1.7"
              strokeLinecap="round"
              opacity="0.62"
            />
          </g>
        ))}
        <path
          d="M28.2 95.4 C27 98.6 27.4 102.6 30.2 105.6 C33.4 103.6 36.2 100.2 36.4 95.2 Z"
          {...base}
          strokeWidth="2.4"
        />
        <path d="M30 98.6 C29.4 101 29.8 103.2 30.6 104.8" {...highlight} strokeWidth="1.7" opacity="0.9" />
        <rect
          x="26.6"
          y="93.4"
          width="11.6"
          height="4.8"
          rx="2.4"
          fill={TIE}
          stroke={HAIR_INK}
          strokeWidth="2"
          transform="rotate(8 32.4 95.8)"
        />
      </g>
    );
    return (
      <g>
        {capHalf}
        <g transform={MIRROR}>{capHalf}</g>
        <path d="M60 12.4 V30.8" {...ink} strokeWidth="1.9" opacity="0.55" />
        <g transform="translate(-2.8 0)">{braid}</g>
        <g transform={MIRROR}>
          <g transform="translate(-2.8 0)">{braid}</g>
        </g>
      </g>
    );
  }

  if (style === "space-buns") {
    const capHalf = (
      <g>
        <path
          d="M60 24.4 C53 19 43 20 36.2 28.6 C31.6 35.2 30.8 45 32.2 55 C33.6 47.6 36.2 41.8 41 38 C46.6 34.8 53.2 33.4 60 34 Z"
          {...base}
        />
        <path d="M53 21.6 C44 22.8 37 28.4 34.2 37" {...highlight} strokeWidth="2.4" opacity="0.95" />
        <path d="M55 27.6 C48 28.8 42.4 33.4 38.6 40.4" {...ink} strokeWidth="1.6" />
      </g>
    );
    const tendril = (
      <g>
        <path
          d="M33 39.6 C29.4 47 29.6 56 33 63 C36 68.6 34.4 73 29.8 74.2 C37.2 77.4 43.2 70.6 40 62.6 C37 56 37.8 47.6 39.6 42.4 Z"
          {...base}
          strokeWidth="2.2"
        />
        <path d="M32.8 44.6 C31 50 31.4 56 34 60.4" {...highlight} strokeWidth="1.9" opacity="0.9" />
        <path d="M36 46 C34.6 51.8 35.6 57.4 38 61.6" {...ink} strokeWidth="1.5" />
      </g>
    );
    const bun = (
      <g>
        <ellipse cx="40.6" cy="17.2" rx="11.8" ry="11.2" fill={hair.base} stroke={HAIR_INK} strokeWidth="2.4" />
        <path d="M33.2 15.2 C34.4 9.8 39.4 6.8 44.8 8.2" {...highlight} strokeWidth="2.2" opacity="0.95" />
        <Coil cx={38.6} cy={18.8} r={5.2} color={hair.shade} width={1.9} opacity={0.58} />
        <path d="M45.4 12.4 C48.6 14 50 17.4 49.6 20.6" {...highlight} strokeWidth="1.8" opacity="0.78" />
      </g>
    );
    const tie = (
      <path
        d="M29.8 22.8 Q37 26.6 45.2 21.8 L46 25.4 Q37.6 30.2 30.6 26.4 Z"
        fill={TIE}
        stroke={HAIR_INK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    );
    return (
      <g>
        {bun}
        <g transform={MIRROR}>{bun}</g>
        {tie}
        <g transform={MIRROR}>{tie}</g>
        {capHalf}
        <g transform={MIRROR}>{capHalf}</g>
        <path d="M60 25.4 V34" {...ink} strokeWidth="1.9" opacity="0.55" />
        {tendril}
        <g transform={MIRROR}>{tendril}</g>
      </g>
    );
  }

  if (style === "afro") {
    const puffs: [number, number, number, boolean, number][] = [
      [36, 31.6, 8, false, -10],
      [84, 31.6, 8, true, 10],
      [48, 23.6, 8.8, true, 0],
      [72, 23.6, 8.8, false, 6],
      [60, 21.6, 9.2, false, 0],
    ];
    return (
      <g>
        <path
          d="M30 43.6 C25.8 36.6 30.2 28.6 38 29.2 C40 21 49 17.6 56 22 C59 15 68.6 15 72 22 C80 18 88.6 23 89 31 C95.4 32.4 96.6 39.6 92 43.8 C88.6 39 84.4 36.8 80.6 35.6 C78 37.6 74.4 36.8 72.6 33.8 C68.6 36.8 63.4 36.4 60 33.6 C56.4 36.8 50.6 36.8 47.2 33.8 C45 37 41.4 38 38.2 36.8 C35.4 38.4 32.2 40.6 30 43.6 Z"
          {...base}
        />
        {puffs.map(([cx, cy, r, flip, rot]) => (
          <CurlPuff key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} hair={hair} flip={flip} rot={rot} swirl={0.56} />
        ))}
      </g>
    );
  }

  return null;
}
