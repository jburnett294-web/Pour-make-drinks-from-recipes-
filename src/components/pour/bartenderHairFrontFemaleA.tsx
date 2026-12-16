// Front layer of female hairstyles: long straight, long waves, long curls,
// bob and pixie cut. Shapes are chunky flat masses with one highlight ribbon.

import type { HairStyleId } from "@/lib/bartender";

import { CurlPuff, HAIR_INK, type HairColors } from "./bartenderHairCore";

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
    const lock = (
      <g>
        <path
          d="M32 36 C23.6 43 23 52.6 18.8 61 C15.6 67.6 17.6 74.6 22.6 78.2 C20.4 83.4 23 89.6 29 90 C35 90.6 38.6 84.6 35.6 79.2 C33 74.6 34.4 69 36.2 63.8 C38 58 36 51.6 34.6 46.6 C33.6 42 33.2 38.6 32 36 Z"
          {...base}
        />
        <path
          d="M29.4 42 C23.8 48.4 24 56 20 63 C17.6 68 18.8 74 22.4 77.2"
          {...highlight}
          strokeWidth="2.4"
          opacity="0.95"
        />
        <path d="M25 81 C24.2 84.6 26 87.6 29 88.4" {...highlight} strokeWidth="1.8" opacity="0.82" />
        <path
          d="M31 43 C28.4 50 29.6 55 26.6 61 C23.6 67 24.6 73.6 27 76.6"
          {...deep}
          strokeWidth="1.6"
        />
      </g>
    );
    const capHalf = (
      <g>
        <path
          d="M60 11.6 C42 11.6 28.8 24 27.8 45 C31.6 39.4 39.4 35.2 48 33.4 C53 32.2 57.2 31.6 60 31.6 Z"
          {...base}
        />
        <path
          d="M50 16.6 C41 20.6 34.6 28.6 32.2 38.6"
          {...highlight}
          strokeWidth="2.3"
          opacity="0.95"
        />
        <path
          d="M48.6 24 C42 27.4 38 32 36 36.8"
          {...highlight}
          strokeWidth="1.7"
          opacity="0.45"
        />
        <path d="M56 19 C48 22 42 28 38.6 35" {...ink} strokeWidth="1.6" />
      </g>
    );
    return (
      <g>
        {lock}
        <g transform={MIRROR}>{lock}</g>
        {capHalf}
        <g transform={MIRROR}>{capHalf}</g>
        <path d="M60 13.6 V31.2" {...ink} strokeWidth="1.9" opacity="0.55" />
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
