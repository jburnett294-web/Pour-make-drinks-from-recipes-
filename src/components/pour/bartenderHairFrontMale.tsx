// Front layer of the male hairstyles: soft, voluminous cartoon hair with
// layered swoops, tapered sides, glossy highlights and clean dark outlines.

import type { HairStyleId } from "@/lib/bartender";

import { CurlPuff, HAIR_INK, Shine, type HairColors } from "./bartenderHairCore";

const MIRROR = "translate(120 0) scale(-1 1)";

export function HairFrontMale({ style, hair }: { style: HairStyleId; hair: HairColors }) {
  const base = {
    fill: hair.base,
    stroke: HAIR_INK,
    strokeWidth: 2.7,
    strokeLinejoin: "round" as const,
    strokeLinecap: "round" as const,
  };
  const layer = {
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
  const deep = {
    fill: "none",
    stroke: hair.deep,
    strokeLinecap: "round" as const,
  };

  if (style === "buzz") {
    return (
      <g>
        <path
          d="M29.4 56 C26.6 46 27.6 33.6 33.6 24 C39.6 14.8 49.6 11 60 11 C70.4 11 80.4 14.8 86.4 24 C92.4 33.6 93.4 46 90.6 56 L86.6 57 C86 49.4 84 43.6 80.4 39.8 C74 37.6 67.4 37 60 37 C52.6 37 46 37.6 39.6 39.8 C36 43.6 34 49.4 33.4 57 Z"
          {...base}
        />
        <path
          d="M34.8 40.4 C37.8 29.4 46.4 19.4 60 16.4 C73.6 19.4 82.2 29.4 85.2 40.4 C80 33 71.4 29.6 60 29.6 C48.6 29.6 40 33 34.8 40.4 Z"
          fill={hair.light}
          opacity="0.22"
        />
        <Shine d="M40 27.6 C46.4 18.6 55.6 14.6 66.4 15.8" hair={hair} width={2.3} opacity={0.86} />
        <Shine d="M53 17.8 C59.6 16.2 67 17 72.6 20.4" hair={hair} width={1.6} opacity={0.7} />
        <path
          d="M42.6 35.8 L42.8 33.8 M48 34.6 L48.2 32.8 M53.6 34 L53.8 32.4 M59.4 33.8 L59.4 32.2 M65.2 34 L65 32.4 M70.8 34.6 L70.6 33 M76 35.6 L75.6 34"
          {...deep}
          strokeWidth="1.4"
          opacity="0.45"
        />
        <path
          d="M31.6 46 C30.8 49.8 31 53 31.6 55.6 M88.4 46 C89.2 49.8 89 53 88.4 55.6"
          {...deep}
          strokeWidth="1.5"
          opacity="0.4"
        />
      </g>
    );
  }

  if (style === "short") {
    return (
      <g>
        <path
          d="M27.4 58.4 C23.4 50.4 22.4 39.4 25.6 29.4 C29.6 16.6 41.4 8.2 55.6 7.2 C57.6 3.6 63.6 1.8 69 4.2 C81.6 4.8 91.8 12.4 96 24.6 C98.8 33.6 98.4 46.4 94.6 58.4 L89.2 59 C88.4 50 86.4 43 82 39.2 C74.4 37.8 65 38.4 56.6 37.4 C50.4 40.2 43.6 41.8 37.4 41.2 C33.4 46.2 30.8 52 30 59 Z"
          {...base}
        />
        {/* Soft side-swept top. */}
        <path
          d="M37.8 36.2 C38.6 24.4 47.4 14 60.6 11.2 C75.6 8.2 89 15.8 93.6 28.4 C86.4 18.6 74.4 16.4 64.4 19.6 C54.6 22.8 45.8 28.8 37.8 36.2 Z"
          {...layer}
        />
        <Shine d="M44.6 25.6 C51 15.8 64.6 11.6 78 15.6" hair={hair} width={2.8} />
        <Shine d="M50.6 22.4 C58.4 17.4 68.4 16.2 77 19.6" hair={hair} width={1.8} opacity={0.82} />
        <Shine d="M28.8 38.4 C26.8 44.4 28 51 30.6 56" hair={hair} width={1.9} opacity={0.78} />
        <path
          d="M70.8 22 C76.8 24.6 81.6 29.2 84.8 35.2 M60 22.6 C55.6 26 51.8 30 49.6 34.2 M78.4 38.8 C82.4 42.2 85.2 47.6 86.6 54 M43.2 34.6 C46 31.8 49 30 52 29"
          {...deep}
          strokeWidth="1.6"
          opacity="0.5"
        />
        <path
          d="M34.6 43.4 C35.6 46.6 35.8 50.4 35.2 54"
          {...highlight}
          strokeWidth="1.5"
          opacity="0.6"
        />
      </g>
    );
  }

  if (style === "side-part") {
    return (
      <g>
        <path
          d="M27.4 58.4 C23.4 50.4 22.4 39.4 25.6 29.4 C29.6 16.6 41.4 8.2 55.6 7.2 C57.6 3.6 63.6 1.8 69 4.2 C81.6 4.8 91.8 12.4 96 24.6 C98.8 33.6 98.4 46.4 94.6 58.4 L89.2 59 C88.6 50.6 86.8 44.2 82.8 40 C74 37.2 63.4 36.2 54.4 36.2 C48.6 39.6 42.6 42 36.8 41.4 C33 46.2 30.8 52 30 59 Z"
          {...base}
        />
        {/* Deep side part with a smooth sweep to the right. */}
        <path
          d="M34.6 39.6 C34 29 37 19 44.6 13.6 C52.4 8.2 64.6 6 76 8.4 C87.4 11 94.6 19 96 28.8 C89.6 19.4 78.6 16.4 68.6 18.8 C58.6 21.4 50 27 44.4 34.8 C42 37 39 38.8 34.6 39.6 Z"
          {...layer}
        />
        <path d="M36.8 17.8 C34.8 24 34.8 31 36.4 37.8" {...deep} strokeWidth="2" opacity="0.62" />
        <Shine d="M41.6 17.4 C49.4 11 60.6 8.8 71.4 10.6" hair={hair} width={2.7} />
        <Shine d="M58 14.4 C68.4 13.2 78.4 16.2 85.6 22.8" hair={hair} width={2} opacity={0.82} />
        <Shine d="M78 28.4 C82.4 32.4 85.4 38.6 86.8 46" hair={hair} width={1.8} opacity={0.7} />
        <path
          d="M48.6 34.2 C53.4 29 60.4 24.8 68.6 22.8 M70.4 20.2 C75.8 22.4 80.4 26.4 83.8 31.6"
          {...deep}
          strokeWidth="1.6"
          opacity="0.5"
        />
      </g>
    );
  }

  if (style === "swept") {
    return (
      <g>
        <path
          d="M27.4 58.4 C23.4 50.4 22 39 24.6 28.6 C26.6 20 31.4 13 38.6 9.4 C42 4.8 48.6 2.8 54.8 4.6 C60.6 1.2 68.6 1 74.6 4.4 C86.8 6 95.6 14.4 97.6 26.4 C99 35.6 97.8 47 94.4 58.4 L89.2 59 C88.8 50 86.8 43 82.2 39.2 C74.2 38 65 37.8 56 36.4 C49.6 39.2 43 40.8 37 40.4 C33 45.8 30.8 52 30 59 Z"
          {...base}
        />
        {/* Tall swept-up quiff. */}
        <path
          d="M34.8 35.4 C31.8 26.4 34.6 15.4 43.4 9.6 C50.8 4.8 60.6 3.4 69.4 5 C79 6.8 87.4 12.4 92 20.6 C84.8 13.8 75.4 11.8 66.6 14.2 C56 17.2 47.6 24.8 43.4 34.6 Z"
          {...layer}
        />
        <Shine d="M40 19.4 C46.4 10.6 57.6 6.8 69 8.2" hair={hair} width={2.9} />
        <Shine d="M53 15.6 C62.4 12.6 72.4 13.4 81 17.6" hair={hair} width={2.2} opacity={0.85} />
        <Shine d="M42.4 30.6 C45.6 22 52 15.8 60.6 13.4" hair={hair} width={1.9} opacity={0.78} />
        <path
          d="M44.6 34.4 C46.4 25.6 52 18.6 60 15.4 M67.4 14.6 C72.4 15.6 77 18 80.8 21.4 M82.4 38.4 C85.4 42 87.6 47.4 88.8 53.6"
          {...deep}
          strokeWidth="1.6"
          opacity="0.5"
        />
      </g>
    );
  }

  if (style === "textured") {
    return (
      <g>
        <path
          d="M27.4 58.4 C23.6 50.4 22.6 39.6 25.8 29.8 C27.6 24.6 30.8 20.4 34.6 17.4 C35.6 12 40.2 8 45.8 8.2 C48.4 4.6 54 3.4 58.2 5.6 C61.4 2.2 68 2.4 71.2 5.8 C76 3.8 82 5.6 84.6 9.8 C90.4 12.2 94.6 17.8 96.2 24.6 C98.8 33.6 98.4 46.4 94.6 58.4 L89.2 59 C88.6 51 86.8 44.6 82.8 40.4 C79.8 37.4 76 35.8 72.6 36.6 C70 33.8 66.4 33.8 63.8 36.2 C61 33.6 57.2 33.8 54.8 36.6 C52 34 48.4 34.4 46 37 C43 35.8 40 36.4 37.6 39 C33.4 44.4 30.8 51.4 30 59 Z"
          {...base}
        />
        <Shine d="M39.4 15.8 C45 9.4 54.4 6.6 63.4 7.8" hair={hair} width={2.5} opacity={0.9} />
        <Shine d="M67 7.4 C73.8 8.2 80.4 11.6 84.8 17.6" hair={hair} width={2.3} opacity={0.85} />
        <Shine d="M46.4 18.2 C50.2 13.6 55.8 11.6 60.8 12.6" hair={hair} width={1.8} opacity={0.75} />
        <path
          d="M45.8 8.6 C45.4 13 46.4 17.8 48.6 22.2 M58.2 6 C57.8 10.8 59 16 61.4 20.4 M71.2 6.2 C70.6 10.4 71.6 15 73.8 18.8 M64 34.6 C65.2 31 65.4 27.4 64.6 24 M52 35.2 C52.8 31.8 53 28.4 52.4 25.2"
          {...deep}
          strokeWidth="1.6"
          opacity="0.5"
        />
      </g>
    );
  }

  if (style === "slick") {
    return (
      <g>
        <path
          d="M28 57.6 C25 47 25.6 35 30.6 25.4 C36 15.4 46.8 11.4 60 11.4 C73.2 11.4 84 15.4 89.4 25.4 C94.4 35 95 47 92 57.6 L88 58.4 C87.6 50.6 85.6 44 81.4 39.8 C73.6 37.2 51.4 37.2 38.6 39.8 C34.4 44 32.4 50.6 32 58.4 Z"
          {...base}
        />
        <path d="M37.4 38.8 C36.4 29 38.6 20 44 14.6" {...deep} strokeWidth="2" opacity="0.62" />
        <path
          d="M42.6 37.4 C43 29.6 46.4 23 52 18.4 M51 36.6 C51.8 28.8 55.6 22.2 61.6 17.8 M60 36.2 C61 28.8 64.4 22.8 69.8 18.8 M69 36.4 C70.4 29.8 73.6 24.4 78 20.6"
          {...deep}
          strokeWidth="1.6"
          opacity="0.55"
        />
        <Shine d="M46.6 22.6 C53.6 14.6 66.6 12.2 78.4 16.4" hair={hair} width={2.8} />
        <Shine d="M59.6 15.8 C67.8 15 76 17.6 82.6 22.4" hair={hair} width={1.9} opacity={0.8} />
        <Shine d="M35.4 26.4 C34.4 32.4 35 38.4 37 43.4" hair={hair} width={1.7} opacity={0.65} />
      </g>
    );
  }

  if (style === "spiky") {
    return (
      <g>
        {/* Short shaved sides. */}
        <path
          d="M33.4 57.6 C30.6 48.6 31.8 39.6 36.4 33.6 L40.2 36.6 C37 41.4 35.8 48.6 36.6 57.8 Z"
          fill={hair.shade}
          opacity="0.42"
        />
        <path
          d="M86.6 57.6 C89.4 48.6 88.2 39.6 83.6 33.6 L79.8 36.6 C83 41.4 84.2 48.6 83.4 57.8 Z"
          fill={hair.shade}
          opacity="0.42"
        />
        {/* Soft chunky crest. */}
        <path
          d="M38.4 37.8 C38 30.6 39.6 23 42.6 15.8 C45.6 20 48.2 24.8 49.8 29.6 C50 22 52.8 14.4 57.4 8.2 C59.2 14 61.4 19.2 64.2 23.4 C65.6 16.2 69.8 9.8 75.6 5.6 C75.4 12 76.8 17.6 79.6 22.6 C82.4 18 86.6 15.4 91 15.6 C87.6 20.4 85.8 26 85.6 31.4 C87.8 29.6 90 29 92.2 29.4 C88.6 33.6 85.8 37 83.8 40 C75.8 37.6 68 36.6 62.2 36.8 C55.6 37 47.4 37.8 38.4 37.8 Z"
          {...base}
        />
        <Shine d="M43 29 C43.8 23 44.2 18.6 43.6 15.2" hair={hair} width={2.1} opacity={0.82} />
        <Shine d="M51.8 30 C52.6 22.6 55 15.6 58 11" hair={hair} width={2.4} opacity={0.9} />
        <Shine d="M66 24.4 C67 18 70.4 12.2 74.6 8" hair={hair} width={2.4} opacity={0.9} />
        <Shine d="M79.6 27.6 C80.2 23 82.2 18.8 85.6 16.2" hair={hair} width={2} opacity={0.8} />
        <path
          d="M49.8 29.6 C50.4 24.6 50.2 20.2 49 16.8 M64.2 23.4 C64.8 18.8 64.8 14.4 63.8 10.6 M79.6 22.6 C79 18.8 78.4 15 77.8 11.8"
          {...deep}
          strokeWidth="1.6"
          opacity="0.52"
        />
      </g>
    );
  }

  if (style === "curly-top") {
    const puffs: [number, number, number, boolean, number][] = [
      [32, 34.4, 7.2, false, -12],
      [88, 34.4, 7.2, true, 12],
      [33.4, 23.4, 8.4, false, -8],
      [86.6, 23.4, 8.4, true, 8],
      [41.6, 14.4, 8.8, true, -4],
      [78.4, 14.4, 8.8, false, 4],
      [51.6, 10, 9, false, 0],
      [68.4, 10, 9, true, 0],
      [60, 14.8, 8.4, false, 0],
      [42.2, 25.4, 8, false, 6],
      [77.8, 25.4, 8, true, -6],
      [60, 25.2, 8.2, false, 0],
      [51, 27.6, 7.4, true, 4],
      [69, 27.6, 7.4, false, -4],
    ];
    return (
      <g>
        <path
          d="M29.6 55 C26.8 42 31.4 28.6 42 23.4 C50 19.8 70 19.8 78 23.4 C88.6 28.6 93.2 42 90.4 55 L87.8 57.2 C86.8 49.6 84.4 44 80.2 40.8 C72 38.2 67.2 37.4 60 37.4 C52.8 37.4 48 38.2 39.8 40.8 C35.6 44 33.2 49.6 32.2 57.2 Z"
          {...base}
        />
        {puffs.map(([cx, cy, r, flip, rot]) => (
          <CurlPuff key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} hair={hair} flip={flip} rot={rot} swirl={0.54} />
        ))}
        <path
          d="M31.6 45 C30.6 49.4 30.8 53.4 31.8 56.8 M88.4 45 C89.4 49.4 89.2 53.4 88.2 56.8"
          {...deep}
          strokeWidth="1.5"
          opacity="0.45"
        />
      </g>
    );
  }

  if (style === "wavy-short") {
    const sideWave = (
      <g>
        <path
          d="M30.6 41.6 C25.8 45.6 25.4 52.4 28.8 57 C30.8 59.6 30 62 26.8 62.8 C33.4 65.8 38.8 60.6 36.2 55 C33.6 49.6 35 44.6 38.4 41.6 Z"
          {...layer}
          strokeWidth="2.5"
        />
        <Shine d="M31 45.6 C28.8 49.4 29 53.6 31 57.2" hair={hair} width={1.9} opacity={0.86} />
        <path d="M33.8 47.4 C32.6 51 33 54.8 34.8 58" {...deep} strokeWidth="1.4" opacity="0.48" />
      </g>
    );
    return (
      <g>
        {sideWave}
        <g transform={MIRROR}>{sideWave}</g>
        <path
          d="M27.6 58.4 C23.4 50.4 22.4 39.6 25.6 29.6 C29.6 16.8 41.4 8.2 55.6 7.2 C57.6 3.6 63.6 1.8 69 4.2 C81.6 4.8 91.8 12.4 96 24.6 C98.8 33.6 98.4 46.4 94.6 58.4 L89.2 59 C88.4 50.4 86.4 43.4 82 39.6 C78.6 38.6 75.2 36.4 72.8 33.2 C69.6 36.8 64.2 38 60 35.8 C57.4 38.4 53.2 39 49.8 37 C47 38.6 44 38.8 41.4 37.8 C38.2 42.4 35.2 48.2 34.2 56.4 L30 59 Z"
          {...base}
        />
        <path
          d="M37.8 36.2 C38.8 24.4 47.6 14 60.6 11.2 C75.6 8.2 89 15.8 93.6 28.4 C86.4 18.8 74.6 16.6 64.8 19.8 C55 23 46 29 37.8 36.2 Z"
          {...layer}
        />
        <Shine d="M44.6 25.4 C51.4 15.8 64.6 11.8 77.6 15.6" hair={hair} width={2.7} />
        <Shine d="M51.6 22.6 C59.4 18 68.6 17.2 76.6 20.2" hair={hair} width={1.9} opacity={0.82} />
        <Shine d="M69.6 21.6 C75.6 24.4 80.6 28.8 84 34.8" hair={hair} width={1.8} opacity={0.76} />
        <path
          d="M70.2 22.2 C68 28.2 63.4 32 58.6 33.4 M50 25.6 C47.2 30.2 45.4 34.2 45.6 37.4 M78.6 38.6 C81.8 42 84.2 47 85.6 53"
          {...deep}
          strokeWidth="1.5"
          opacity="0.48"
        />
      </g>
    );
  }

  if (style === "mohawk") {
    const sideFade = (
      <path
        d="M31.6 57.8 C29.2 48.8 31 39.8 36.6 34.4 L41 37.2 C37.6 41.8 36.2 48.8 36.8 58 Z"
        fill={hair.shade}
        opacity="0.42"
      />
    );
    return (
      <g>
        {sideFade}
        <g transform={MIRROR}>{sideFade}</g>
        <path
          d="M42.6 36.6 C43 31 44.4 25.2 46.6 18.4 C49 22.6 51 26.8 52.4 30.4 C52.2 24 53.8 17 56.8 10.4 C58.6 16.4 60.8 21.4 63.4 25 C63.8 18.4 66.6 11.6 71.2 6.2 C71 12.8 72 18.6 74.6 23.2 C77 18.6 80.8 15 85.2 14.2 C82.2 19.2 81.2 25 81.8 30.2 C83.6 28 85.4 26.8 87.4 26.4 C84.8 30.6 83.4 34.2 82.8 37.2 L75.4 35.2 L70.2 32.8 L65 35.4 L60.4 32.2 L55.4 35.4 L50.4 33 L46.4 35.8 Z"
          {...base}
          strokeWidth="2.6"
        />
        <Shine d="M48.8 31 C49.2 26 49.6 21.2 50.2 17" hair={hair} width={2.1} opacity={0.85} />
        <Shine d="M57.6 26 C58 20.4 59.6 14.6 61.8 10.4" hair={hair} width={2.3} opacity={0.9} />
        <Shine d="M74.6 23.6 C75.6 19.4 77.6 15.8 80.4 13.4" hair={hair} width={2.1} opacity={0.85} />
        <path
          d="M52.4 30.4 C52.8 25 53.6 19.8 54.8 15.2 M63.4 25.4 C64 19.8 65.8 14 68.6 9.4 M74.6 23.2 C75.4 19.6 77.2 16.2 79.4 13.8"
          {...deep}
          strokeWidth="1.6"
          opacity="0.5"
        />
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
        <Shine d="M55.6 16.4 C47.4 19.6 41.6 26 39.2 35.2" hair={hair} width={2.4} />
        <path d="M43 30.8 C45.4 31.8 47.6 31.2 49.6 29.6 M40.8 37 C43 37.8 45.2 37.2 47 35.8" {...deep} strokeWidth="1.5" opacity="0.55" />
      </g>
    );
    const topRight = (
      <g>
        <path
          d="M62.6 13.4 C73.6 15.4 82.2 23.6 84.2 35.4 C84.8 40.2 79.8 41.4 76.6 37.6 C73.6 29.4 68 23.2 59.6 19 Z"
          {...base}
        />
        <Shine d="M64.4 16.4 C72.6 19.6 78.4 26 80.8 35.2" hair={hair} width={2.2} opacity={0.9} />
        <path d="M77 30.8 C74.6 31.8 72.4 31.2 70.4 29.6 M79.2 37 C77 37.8 74.8 37.2 73 35.8" {...deep} strokeWidth="1.5" opacity="0.55" />
      </g>
    );
    const topCenter = (
      <g>
        <path
          d="M58.6 12.2 C54.6 17.6 52.6 25.4 54.2 32.8 C55.6 37.2 63.6 37.2 65.2 32.8 C66.6 25.8 65 17.6 62 12.2 Z"
          {...base}
        />
        <Shine d="M56.4 32.4 Q60 34.4 63.4 32.2" hair={hair} width={2.2} />
        <path d="M55 24 C57 25.2 59 24.8 60.8 23.4 M65 24 C63 25.2 61 24.8 59.2 23.4 M55.2 30.2 C57.2 31.2 59 30.8 60.8 29.6 M64.8 30.2 C62.8 31.2 61 30.8 59.2 29.6" {...deep} strokeWidth="1.4" opacity="0.55" />
        <path d="M53 25.2 Q60 28.4 67 25.2 L67 28.4 Q60 31.6 53 28.4 Z" fill="#f4b62f" stroke={HAIR_INK} strokeWidth="1.9" strokeLinejoin="round" />
      </g>
    );
    const sideLoc = (
      <g>
        <path
          d="M33.4 36.2 C28 43.4 26.4 53 28.2 61.4 C29.4 65.8 34.2 65.2 34.8 60.6 C33.6 53 35 46 38.4 40 Z"
          {...base}
          strokeWidth="2.6"
        />
        <Shine d="M31.6 43 C29.6 49.4 29.4 56 31 61.4" hair={hair} width={2.2} />
        <path d="M28.4 49 C30.2 49.8 32 49.4 33.6 48.2 M28 58.4 C29.8 59 31.4 58.4 32.8 57.2 M29.6 63.6 C30.6 62.8 31.4 61.8 32 60.6" {...deep} strokeWidth="1.4" opacity="0.55" />
        <path d="M26.8 52.6 Q30.6 55.8 34.8 52.8 L34.6 56.4 Q30.6 59.4 26.4 56.2 Z" fill="#f4b62f" stroke={HAIR_INK} strokeWidth="1.8" strokeLinejoin="round" />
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
