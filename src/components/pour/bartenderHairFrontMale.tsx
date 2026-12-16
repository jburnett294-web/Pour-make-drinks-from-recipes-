// Front layer of the male hairstyles: soft, chunky flat shapes with a warm
// outline, one or two highlight ribbons and a few short strand lines.

import type { HairStyleId } from "@/lib/bartender";

import { CurlPuff, HAIR_INK, type HairColors } from "./bartenderHairCore";

const MIRROR = "translate(120 0) scale(-1 1)";

export function HairFrontMale({ style, hair }: { style: HairStyleId; hair: HairColors }) {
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
    opacity: 0.4,
  };
  const deep = {
    fill: "none",
    stroke: hair.deep,
    strokeLinecap: "round" as const,
    opacity: 0.5,
  };

  if (style === "buzz") {
    return (
      <g>
        <path
          d="M31.4 52 C28.4 35 38.8 15.6 60 14.6 C81.2 15.6 91.6 35 88.6 52 L86.6 55.4 C86 49 84.4 44 81.8 40.4 C76 35.6 68.4 33.8 60 33.8 C51.6 33.8 44 35.6 38.2 40.4 C35.6 44 34 49 33.4 55.4 Z"
          {...base}
        />
        <path d="M38 36.6 C41 24.6 50 18.6 62 17.8" {...highlight} strokeWidth="2.4" opacity="0.85" />
        <path
          d="M45 35.8 L45.4 33.4 M51 34.8 L51.4 32.6 M57 34.2 L57.2 32.2 M63.4 34.2 L63.2 32.2 M69.6 34.8 L69.2 32.6 M75.4 35.8 L74.8 33.6"
          {...ink}
          strokeWidth="1.4"
          opacity="0.28"
        />
      </g>
    );
  }

  if (style === "short") {
    return (
      <g>
        <path
          d="M30.6 54 C27.4 35 38 13.6 60 12.8 C82 13.6 92.6 35 89.4 54 L86.8 55.6 C86.2 48 84.4 42 80.6 37.6 C76 36.4 70 35.6 64 36 C57 36.6 49 37 41.4 36.6 C37.8 41 35.2 47.6 34.4 55.6 Z"
          {...base}
        />
        {/* Soft side-swept top. */}
        <path
          d="M42 33.4 C43 22.6 52.6 12.4 66.8 13 C80 13.6 90.2 24.6 89.6 38 C86.6 30.4 81 25.6 73.6 24 C64.6 27.6 53.4 30.6 42.8 32.2 Z"
          fill={hair.base}
        />
        <path d="M42.8 32.2 C53.4 30.6 64.6 27.6 73.6 24" fill="none" stroke={HAIR_INK} strokeWidth="2" strokeLinecap="round" />
        <path d="M48 26.6 C52.6 18.4 62.4 15 72.4 16.6" {...highlight} strokeWidth="2.6" opacity="0.9" />
        <path d="M74 26.6 C79 29 83 33.6 85.2 39.4" {...deep} strokeWidth="1.5" />
      </g>
    );
  }

  if (style === "side-part") {
    return (
      <g>
        <path
          d="M30.6 54 C27.4 35 38 13.6 60 12.8 C82 13.6 92.6 35 89.4 54 L86.8 55.6 C86.2 48 84 41.6 80 36.8 C71 36.8 57 36.8 46.6 35 C41.4 38.6 36.4 46.6 34.4 55.6 Z"
          {...base}
        />
        <path
          d="M40.6 29.6 C44 19.8 54.6 12.4 67.4 13.2 C80 14 90 25.4 89.6 38.6 C86.4 30.2 79.8 25.4 72 24.4 C63 28.6 51.6 31.8 42.6 31.4 Z"
          fill={hair.base}
        />
        <path d="M42.6 31.4 C51.6 31.8 63 28.6 72 24.4" fill="none" stroke={HAIR_INK} strokeWidth="2" strokeLinecap="round" />
        <path d="M41 19.6 C40.4 25.6 41 30.6 43 34" {...deep} strokeWidth="1.8" opacity="0.6" />
        <path d="M49 21.4 C57 15.4 67.6 14.6 77.4 19.2" {...highlight} strokeWidth="2.6" opacity="0.9" />
        <path d="M59.6 18.8 C68.4 18.4 77 21.2 83 27.4" {...deep} strokeWidth="1.4" opacity="0.45" />
      </g>
    );
  }

  if (style === "swept") {
    return (
      <g>
        <path
          d="M30.6 54 C27.4 35 38 13.6 60 12.8 C82 13.6 92.6 35 89.4 54 L86.8 55.6 C86.2 48 84 41.6 80 36.8 C71 36.8 63 35.8 57 33 C50 36.4 43 37 38.4 36.2 C35.8 40.8 34.4 47.6 34.4 55.6 Z"
          {...base}
        />
        {/* Tall swept-up quiff. */}
        <path
          d="M38.6 34.6 C34.6 26 36.8 15.4 46 9.6 C55 4 68 3.6 78.4 8 C87 12 91.6 19.8 90.8 28.4 C84.4 19.8 75.4 16.2 65.4 18.2 C55.4 20.2 48 25.6 44.8 34.6 Z"
          {...base}
        />
        <path d="M46.4 21.6 C50.4 13.4 60 8.8 71 8.8" {...highlight} strokeWidth="2.8" opacity="0.9" />
        <path d="M44 30.2 C47 19.2 56 12.4 68 11.4" {...deep} strokeWidth="1.5" opacity="0.45" />
      </g>
    );
  }

  if (style === "textured") {
    return (
      <g>
        <path
          d="M30.6 54 C27.4 35 36.6 17 53 12.8 C55 9.6 59 8.2 62.6 10.2 C65.6 7.4 70.6 7.6 73.4 10.6 C85.6 15 92.6 32 89.4 54 L86.8 55.6 C86.2 48.6 84.6 42.6 81.6 38.2 C79.6 35.6 77 34.6 74.6 35.6 C72 32.8 68.6 32.6 66 35 C63.4 32.2 59.8 32.2 57.4 35 C54.6 32.8 51.2 33.2 49 35.8 C46.4 34.8 43.8 35.6 41.8 38 C38.6 42 35.4 48 34.4 55.6 Z"
          {...base}
        />
        <path d="M39.6 33.4 C41.6 24.4 48 18.4 56 15.8" {...highlight} strokeWidth="2.3" opacity="0.85" />
        <path d="M62 16.8 C68 15.4 74 16.8 78.6 20.4" {...highlight} strokeWidth="2.2" opacity="0.8" />
        <path d="M57 9.8 C56.4 14.4 56.6 19.6 58 24.6 M69.4 9.4 C68.8 13.6 69 18 70.4 22" {...deep} strokeWidth="1.4" opacity="0.45" />
      </g>
    );
  }

  if (style === "slick") {
    return (
      <g>
        <path
          d="M30.6 53 C27.6 35 37.4 14.6 60 12 C82.6 10 93.6 27.6 90 51.6 L86.8 55.4 C86.4 47.4 83.4 39.6 77 35.4 C68.6 32.6 51.4 32.6 43 35.4 C36.6 39.6 34.4 47.4 34.4 55.4 Z"
          {...base}
        />
        <path
          d="M46 33.6 C44 26 47.6 19 55 14.8 M55 32.4 C53.6 25 57 18.6 64 15 M65 32.4 C65.6 25.4 69.4 20 75.6 17.6"
          {...deep}
          strokeWidth="1.4"
          opacity="0.42"
        />
        <path d="M46.6 18.6 C53.6 12.4 66.6 10.6 77.4 14.2" {...highlight} strokeWidth="2.6" opacity="0.9" />
      </g>
    );
  }

  if (style === "spiky") {
    return (
      <g>
        {/* Short shaved sides. */}
        <path
          d="M34.8 55.4 C32.4 43.6 37 34.8 43.6 31.8 L45.2 37.2 C39.8 37.8 36.8 45.4 37.2 55.8 Z"
          fill={hair.shade}
          opacity="0.32"
        />
        <path
          d="M85.2 55.4 C87.6 43.6 83 34.8 76.4 31.8 L74.8 37.2 C80.2 37.8 83.2 45.4 82.8 55.8 Z"
          fill={hair.shade}
          opacity="0.32"
        />
        {/* Soft chunky crest. */}
        <path
          d="M38.6 37 C38.8 30.6 40 24 42 17.6 C45.4 21.4 47.8 25.6 49.2 29.4 C50 22.4 52.8 15 57.4 8.6 C59 14.6 61 19.6 63.4 23.4 C65.6 16.8 69.6 10.8 75 6.6 C74.6 12.8 75.8 18.2 78.4 22.8 C81.6 18.8 85.6 16.4 90 16.6 C86.4 21 84.6 26 84.2 31.4 C86.4 29.6 88.4 29 90.4 29.4 C86.8 33.2 84.2 36.4 82.6 38.8 C74 36.8 67.2 35.4 62 35.6 C55.4 35.8 46.8 36.8 38.6 37 Z"
          {...base}
        />
        <path d="M48.6 29.2 C47.8 24.4 46.4 20.2 44.4 16.8 M62.6 23.6 C62.4 18.4 60.6 13.6 58.6 9.6 M77.6 22.6 C76.8 17.2 75.4 11.6 73.8 7.2" {...deep} strokeWidth="1.5" opacity="0.45" />
        <path d="M41.8 29.6 C42.2 24.8 42.8 20.8 43.6 17.6" {...highlight} strokeWidth="2" opacity="0.8" />
        <path d="M51 29.6 C51.8 22.8 54 15.6 56.6 10" {...highlight} strokeWidth="2.2" opacity="0.85" />
        <path d="M65.2 23.8 C66 18.6 69 12.6 72.8 8.2" {...highlight} strokeWidth="2.1" opacity="0.82" />
      </g>
    );
  }

  if (style === "curly-top") {
    const puffs: [number, number, number, boolean, number][] = [
      [42, 27.4, 8.8, false, -10],
      [60, 16.6, 10.2, true, 0],
      [78, 27.4, 8.8, false, 10],
      [51, 26.4, 7.8, false, 6],
      [69, 26.4, 7.8, true, -6],
      [60, 25.6, 8, false, 0],
    ];
    return (
      <g>
        <path
          d="M33 53 C30.4 40 36 27 46 23 C53 20 67 20 74 23 C84 27 89.6 40 87 53 L85.2 55.6 C84.2 48 82 42 78 38.4 C71 36.6 66 36 60 36 C54 36 49 36.6 42 38.4 C38 42 35.8 48 34.6 55.6 Z"
          {...base}
        />
        {puffs.map(([cx, cy, r, flip, rot]) => (
          <CurlPuff key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} hair={hair} flip={flip} rot={rot} />
        ))}
      </g>
    );
  }

  if (style === "wavy-short") {
    const sideWave = (
      <>
        <path
          d="M32.6 38.8 C27.4 43.6 27.2 50.6 30.6 55.6 C32.4 58 31.8 60.6 28.8 61.4 C34.6 64.2 39.6 59.4 37.2 54 C34.8 48.8 36.2 43.8 39.4 40.6 Z"
          {...base}
        />
        <path d="M31.8 43 C29.8 46.8 30 50.6 31.8 54" {...highlight} strokeWidth="1.8" opacity="0.85" />
      </>
    );
    return (
      <g>
        <path
          d="M30.6 53 C27.4 38 32.4 24 41.4 18 C45.8 10.4 56 8 63.4 11.8 C69.6 6.2 80.6 9.4 83.4 17.6 C90 21.8 93 34 89.4 53 L86.6 55.6 C85.8 48.6 83.8 42.4 80.4 37.6 C77.2 36.8 74.2 34.8 72 31.8 C68.6 35.4 63.4 36.8 59.4 34.4 C57 37 52.8 37.8 49.4 35.6 C46.6 37 43.6 37.2 41 36.4 C38.2 41 35.4 47.4 34.6 55.6 Z"
          {...base}
        />
        {sideWave}
        <g transform={MIRROR}>{sideWave}</g>
        <path d="M41.4 20.6 C47.8 12.4 58 10.6 66 13.4" {...highlight} strokeWidth="2.5" opacity="0.88" />
        <path d="M37.4 30.4 C42.2 24.8 49 22.4 56 23.8" {...highlight} strokeWidth="2" opacity="0.8" />
        <path d="M70 12.8 C76.8 13.4 81.8 18.2 84.4 25" {...highlight} strokeWidth="2" opacity="0.82" />
        <path d="M70 18.2 C68 24.4 63.6 28 59.4 29 M50 23.6 C47 28.8 45 32.6 45.6 35.6" {...deep} strokeWidth="1.4" opacity="0.42" />
      </g>
    );
  }

  if (style === "mohawk") {
    return (
      <g>
        <path
          d="M34.8 55.8 C32.2 43.6 37.4 33.8 44.6 30.6 L46.6 36.4 C40.8 37 37.2 45.2 37.6 56 Z"
          fill={hair.shade}
          opacity="0.32"
        />
        <path
          d="M85.2 55.8 C87.8 43.6 82.6 33.8 75.4 30.6 L73.4 36.4 C79.2 37 82.8 45.2 82.4 56 Z"
          fill={hair.shade}
          opacity="0.32"
        />
        <path
          d="M42.6 35.2 C42.8 29.8 44 24.4 46 18 C48.6 22 50.6 26 51.8 29.4 C51.6 23.4 53 16.6 55.8 10.4 C57.6 16.6 59.8 21.6 62.4 25.2 C62.6 18.6 65.4 11.6 70 6.2 C69.8 12.8 70.8 18.6 73.4 23.2 C75.8 18.6 79.6 15 84 14 C81 19 80 24.8 80.6 30 C82.4 27.8 84.2 26.6 86.2 26.2 C83.6 30.4 82.2 34 81.6 37.2 L75 35 L70 32.4 L65 35 L60.4 31.8 L55.4 35 L50.4 32.6 L46.4 35.4 Z"
          {...base}
        />
        <path d="M51.8 29.4 C52.2 24 53 18.6 54.2 13 M62.4 25.2 C63.2 19 65 12.6 67.4 8 M73.4 23.2 C74.6 18.6 77 14.6 80 12.6" {...deep} strokeWidth="1.5" opacity="0.45" />
        <path d="M45 30.6 C45.6 26.4 46.6 22.2 47.8 18.6" {...highlight} strokeWidth="2" opacity="0.8" />
        <path d="M53 30.6 C53.8 24.4 55.6 17.6 57.6 13" {...highlight} strokeWidth="2.1" opacity="0.85" />
        <path d="M64.4 25.6 C65.6 19.8 68.4 13.6 72.4 9.4" {...highlight} strokeWidth="2.1" opacity="0.82" />
      </g>
    );
  }

  if (style === "dreadlocks") {
    const topLeft = (
      <g>
        <path
          d="M57.4 13.4 C46 15.4 37.4 23.6 35.6 35.4 C35 40.2 40 41.4 43.2 37.6 C46.2 29.4 51.8 23.2 60.4 19 Z"
          {...base}
        />
        <path d="M55.6 16.4 C47.4 19.6 41.6 26 39.2 35.2" {...highlight} strokeWidth="2.2" opacity="0.88" />
        <path d="M43 30.8 C45.4 31.8 47.6 31.2 49.6 29.6 M40.8 37 C43 37.8 45.2 37.2 47 35.8" {...deep} strokeWidth="1.5" />
      </g>
    );
    const topRight = (
      <g>
        <path
          d="M62.6 13.4 C73.6 15.4 82.2 23.6 84.2 35.4 C84.8 40.2 79.8 41.4 76.6 37.6 C73.6 29.4 68 23.2 59.6 19 Z"
          {...base}
        />
        <path d="M64.4 16.4 C72.6 19.6 78.4 26 80.8 35.2" {...highlight} strokeWidth="2" opacity="0.85" />
        <path d="M77 30.8 C74.6 31.8 72.4 31.2 70.4 29.6 M79.2 37 C77 37.8 74.8 37.2 73 35.8" {...deep} strokeWidth="1.5" />
      </g>
    );
    const topCenter = (
      <g>
        <path
          d="M58.6 12.2 C54.6 17.6 52.6 25.4 54.2 32.8 C55.6 37.2 63.6 37.2 65.2 32.8 C66.6 25.8 65 17.6 62 12.2 Z"
          {...base}
        />
        <path d="M56.4 32.4 Q60 34.4 63.4 32.2" fill="none" stroke={hair.light} strokeWidth="2" strokeLinecap="round" opacity="0.85" />
        <path d="M55 24 C57 25.2 59 24.8 60.8 23.4 M65 24 C63 25.2 61 24.8 59.2 23.4 M55.2 30.2 C57.2 31.2 59 30.8 60.8 29.6 M64.8 30.2 C62.8 31.2 61 30.8 59.2 29.6" {...deep} strokeWidth="1.4" />
        <path d="M53 25.2 Q60 28.4 67 25.2 L67 28.4 Q60 31.6 53 28.4 Z" fill="#f4b62f" stroke={HAIR_INK} strokeWidth="1.8" strokeLinejoin="round" />
      </g>
    );
    const sideLoc = (
      <g>
        <path
          d="M33.4 36.2 C28 43.4 26.4 53 28.2 61.4 C29.4 65.8 34.2 65.2 34.8 60.6 C33.6 53 35 46 38.4 40 Z"
          {...base}
        />
        <path d="M31.6 43 C29.6 49.4 29.4 56 31 61.4" {...highlight} strokeWidth="2" opacity="0.85" />
        <path d="M28.4 49 C30.2 49.8 32 49.4 33.6 48.2 M28 58.4 C29.8 59 31.4 58.4 32.8 57.2 M29.6 63.6 C30.6 62.8 31.4 61.8 32 60.6" {...deep} strokeWidth="1.4" />
        <path d="M26.8 52.6 Q30.6 55.8 34.8 52.8 L34.6 56.4 Q30.6 59.4 26.4 56.2 Z" fill="#f4b62f" stroke={HAIR_INK} strokeWidth="1.7" strokeLinejoin="round" />
      </g>
    );
    return (
      <g>
        <path
          d="M31 51 C28 32 39 12.6 60 12 C81 12.6 92 32 89 51 L86.2 55.6 C85.4 48 82.8 41 78 36.2 C71 36.2 66 34.2 62 30.4 C57 34.2 49 36.2 42 36.2 C37.2 41 34.6 48 33.8 55.6 Z"
          {...base}
        />
        {topLeft}
        {topRight}
        {topCenter}
        {sideLoc}
        <g transform={MIRROR}>{sideLoc}</g>
      </g>
    );
  }

  return null;
}
