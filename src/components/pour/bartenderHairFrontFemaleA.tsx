// Front layer of female hairstyles: long straight, long waves, long curls,
// bob and pixie cut. Shapes are chunky flat masses with one highlight ribbon.

import type { HairStyleId } from "@/lib/bartender";

import { CurlPuff, HAIR_INK, Shine, type HairColors } from "./bartenderHairCore";

const MIRROR = "translate(120 0) scale(-1 1)";

export function HairFrontFemaleA({ style, hair }: { style: HairStyleId; hair: HairColors }) {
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

  if (style === "long") {
    const half = (
      <g>
        <path
          d="M60 12.6 C42.6 12.6 30.2 24 28.4 43 C26.6 58 25 76 26.6 91 C27.4 98.6 35 102 39.2 95.4 C42.4 90.6 38.8 82 39.2 74 C39.6 62 37.4 52 34.2 45.4 C36.6 40.6 48.4 36.2 60 34.6 Z"
          {...base}
        />
        <path
          d="M51 19 C39.4 25 33.6 36 31.8 52 C30.2 66 29.8 82 31.4 93"
          {...highlight}
          strokeWidth="2.3"
          opacity="0.95"
        />
        <path
          d="M56 24 C46 28 40 35 36 45 C33 54 33.6 64 35 72"
          {...highlight}
          strokeWidth="1.7"
          opacity="0.45"
        />
        <path
          d="M53 24 C44 28.6 38.6 37 35.6 47 C33 57 34.4 66 35.8 73"
          {...ink}
          strokeWidth="1.6"
          opacity="0.42"
        />
      </g>
    );
    return (
      <g>
        {half}
        <g transform={MIRROR}>{half}</g>
        <path d="M60 14 V33.4" {...ink} strokeWidth="1.9" opacity="0.55" />
      </g>
    );
  }

  if (style === "waves") {
    const half = (
      <g>
        <path
          d="M60 7.2 C53 7.2 47 8.4 41.4 11.2 C32.4 15.8 26 23.4 22.6 32.4 C19.8 40 19 46.4 14.4 52.6 C8.8 60.2 8.6 69 13.6 75.6 C8.4 83.8 8.2 94 14.4 101.2 C10.6 109.8 14.4 119.2 23 123.6 L34 123.6 C38.4 120.2 38.2 114.6 34 110.6 C30.8 107.2 33.4 102.2 37.6 98.6 C40.8 95.4 38.8 90.2 34.2 87 C30.6 84 32.4 78.8 35.6 75.4 C38 72.6 36.2 67.2 32.6 64 C29.8 61 30.6 56 32.6 53 C34.6 50 34.2 45.6 31.6 43 C29.6 40 30.8 36.8 34.8 36.2 C40.4 35.2 49 34 60 34.8 Z"
          {...base}
        />
        <Shine d="M49.4 12.4 C40.4 16.2 33 23.4 28.6 33" hair={hair} width={2.8} />
        <Shine d="M22.6 37 C19.6 43.4 19.8 48.4 16.2 53.8" hair={hair} width={2} opacity={0.8} />
        <Shine d="M16.6 58.4 C11.6 64 12.2 71 16 76" hair={hair} width={2.7} opacity={0.94} />
        <Shine d="M13.6 83.4 C9.8 90.4 11 97 15.8 101" hair={hair} width={2.6} opacity={0.94} />
        <Shine d="M18.4 108.6 C16.6 113.6 18.8 118.6 23.6 120.6" hair={hair} width={2.4} />
        <Shine d="M29 25.4 C34.8 19 43 15 51 14" hair={hair} width={1.8} opacity={0.66} />
        <path
          d="M54 10.4 C45.6 13 38.4 18.4 33.8 26.4 M27.6 33.8 C23.6 40.4 24 47 20.4 53 M19.4 64 C15.8 70 17 76.4 20.6 80.4 M18.4 91.6 C15.6 97 17.4 102.6 21.8 106 M24.4 113.4 C23 116.6 24.8 119.8 27.6 121.6 M42.4 19.4 C35.4 24.6 31.6 31.6 30.4 38.6"
          {...deep}
          strokeWidth="1.6"
          opacity="0.55"
        />
      </g>
    );
    const frameLock = (
      <g transform="translate(-2.6 0)">
        <path
          d="M36.4 36.6 C31.4 40.4 29 46.2 30.2 52 C31.2 56.8 27.8 60.2 28.4 65 C29 69.6 32.6 71.6 31.6 76.2 C30.6 80.4 27.2 83 28.2 87.4 C29.2 91.4 34.4 91.2 35.8 87 C37 83 33.6 80.6 34.4 76.2 C35.2 71.8 38.2 69 37 64.4 C35.8 59.8 35.4 55.6 37.4 51.4 C39.2 47.6 41 43.8 42.2 40 Z"
          {...base}
          strokeWidth="2.4"
        />
        <Shine
          d="M34.4 42.4 C31.4 46.4 30.8 51.4 32.4 55.6 C30.4 59.6 30.2 64.4 32.6 68 C31.4 72 31.2 76 33 79.4 C31.8 82.6 31.8 85.4 32.8 87.6"
          hair={hair}
          width={1.8}
          opacity={0.88}
        />
        <path
          d="M33.2 45.6 C32.4 49.6 32.8 53.4 34.4 56.8 M33.4 68.4 C33.6 72.6 34.6 76.6 33.8 80.4"
          {...deep}
          strokeWidth="1.3"
          opacity="0.5"
        />
      </g>
    );
    return (
      <g>
        {half}
        <g transform={MIRROR}>{half}</g>
        {frameLock}
        <g transform={MIRROR}>{frameLock}</g>
        <path d="M60 8 V34.2" {...ink} strokeWidth="2" opacity="0.55" />
        <Shine d="M57.4 12 C55.6 19 56 27 58 32.4" hair={hair} width={1.5} opacity={0.6} />
      </g>
    );
  }

  if (style === "curls") {
    const sideCurls: [number, number, number, boolean, number][] = [
      [31.4, 43, 6.4, false, -10],
      [29, 55.8, 6.3, true, 8],
    ];
    const topCurls: [number, number, number, boolean, number][] = [
      [40, 27.4, 8, false, -14],
      [74.8, 26.6, 8.2, true, 12],
      [50.8, 21.6, 8.8, true, 0],
      [62.8, 22.2, 8.8, false, 8],
      [60, 28.8, 6.6, false, 0],
    ];
    return (
      <g>
        <path
          d="M32 43.6 C27.8 37.2 30.4 29.4 38 28.6 C39.2 20.6 47.4 16.2 55 20.6 C58 13.6 67.4 13.4 71.4 19.6 C79.4 16.6 88 22 88.4 29.8 C95.4 31 97 39.2 92.4 45 C88.8 39 84.6 35.8 80.6 34.6 C78 36.6 74.6 36 72.8 33.2 C68.8 36.2 63.4 35.8 60.2 33 C56.6 36.2 50.8 36.2 47.4 33.2 C45.2 36.2 41.6 37.4 38.4 36 C35.6 37.8 33.4 40.4 32 43.6 Z"
          {...base}
        />
        {sideCurls.map(([cx, cy, r, flip, rot]) => (
          <CurlPuff key={`sl-${cx}`} cx={cx} cy={cy} r={r} hair={hair} flip={flip} rot={rot} />
        ))}
        <g transform={MIRROR}>
          {sideCurls.map(([cx, cy, r, flip, rot]) => (
            <CurlPuff key={`sr-${cx}`} cx={cx} cy={cy} r={r} hair={hair} flip={flip} rot={-rot} />
          ))}
        </g>
        {topCurls.map(([cx, cy, r, flip, rot]) => (
          <CurlPuff key={`t-${cx}-${cy}`} cx={cx} cy={cy} r={r} hair={hair} flip={flip} rot={rot} />
        ))}
      </g>
    );
  }

  if (style === "bob") {
    return (
      <g>
        <path
          d="M60 10.4 C38.6 10.4 25.4 26 25.8 49 C26 64 28 77 34.8 82.6 C40.6 86.6 47.2 82 46 75.4 C45.2 70.4 42.2 65 41.4 58.6 C40.8 51.6 40.2 44.8 39.2 38.4 C45.4 37.6 51 36.2 55.4 34.2 C58.6 35.6 62.8 35.6 66 33.8 C70.6 35.8 75.6 36.8 80.8 37.2 C80 44.8 79.6 51.8 79.2 58.6 C78.6 65.6 76.8 71 75.4 75.4 C74 82 80 86.8 86 82.4 C92.4 77 94 64 94.2 49 C94.6 26 81.4 10.4 60 10.4 Z"
          {...base}
        />
        <path d="M34.2 43.6 C31.2 55.6 30.8 68 33.2 77" {...highlight} strokeWidth="2.3" opacity="0.95" />
        <path d="M85.8 43.6 C88.8 55.6 89.2 68 86.8 77" {...highlight} strokeWidth="2.4" opacity="0.88" />
        <path d="M43 21.6 C50 14 62 11.4 74 14.6" {...highlight} strokeWidth="2.4" opacity="0.95" />
        <path d="M49.4 34.4 C56 31.8 64 31.2 70.6 32.6" {...highlight} strokeWidth="2" opacity="0.6" />
        <path
          d="M33.4 46 C31.4 58 32 69 35.4 78 M86.6 46 C88.6 58 88 69 84.6 78"
          {...ink}
          strokeWidth="1.6"
          opacity="0.46"
        />
        <path
          d="M50.6 35.4 C50.4 32.6 50.8 29.6 51.8 27 M69.2 35 C68.8 32.4 69 30 69.8 28"
          {...deep}
          strokeWidth="1.6"
        />
      </g>
    );
  }

  if (style === "pixie") {
    const wisp = (
      <>
        <path
          d="M33 44 C30.4 51 31.4 58 35 63 C36.6 58.6 36 52 37.4 46.6 Z"
          {...base}
          strokeWidth="2.2"
        />
        <path d="M33.6 48 C32.6 52.4 33.4 56.6 35 59.6" {...highlight} strokeWidth="1.7" opacity="0.85" />
      </>
    );
    return (
      <g>
        <path
          d="M31.4 51 C28 34 38.6 14 59.6 12 C79 10.4 93 25 91 45 C90.6 50 88.6 55 86.6 58 C86 49 83 42.6 78.4 38.4 C73.4 36.6 68 34.4 63.6 30.8 C58.4 33.6 52.4 34.8 46.8 34 C43.4 35.6 40 37.2 36.8 38.4 C35.2 42.4 34.4 48.6 34.6 59 L32 54 Z"
          {...base}
        />
        {/* Side-swept top lock that gives the pixie cut its lift. */}
        <path
          d="M43.8 31 C45.6 22 54.4 14.6 66.4 14.4 C76.6 14.4 85.6 21.6 88.8 33.4 C84 27 77.4 23.6 69.6 23.6 C61 25 52.6 29.2 46.8 34.4 Z"
          {...base}
          strokeWidth="2.2"
        />
        <path d="M44.4 22.4 C43.2 26.4 42.8 30.4 43.8 34.2" {...ink} strokeWidth="2" opacity="0.65" />
        <path d="M40 22 C48 14.4 62 12.4 74 16.6" {...highlight} strokeWidth="2.3" opacity="0.95" />
        <path d="M50 22.6 C58 17.6 69 16.8 78 21" {...highlight} strokeWidth="2.2" opacity="0.7" />
        <path d="M67 30.4 C72 31.8 77 34.4 80.4 37" {...highlight} strokeWidth="1.9" opacity="0.6" />
        <path
          d="M46.8 33.6 C48 28 51 23.6 55 20.4 M64 29.8 C68 30.6 72 32.4 75.6 35"
          {...ink}
          strokeWidth="1.6"
          opacity="0.48"
        />
        {wisp}
        <g transform={MIRROR}>{wisp}</g>
      </g>
    );
  }

  return null;
}
