// Back layer of the flat cartoon hair: skull caps, long hair behind the
// shoulders, ponytails, buns, braids and the big curly silhouettes.

import type { HairStyleId } from "@/lib/bartender";

import { Coil, HAIR_INK, type HairColors } from "./bartenderHairCore";

const MIRROR = "translate(120 0) scale(-1 1)";

function ShortCap({ hair }: { hair: HairColors }) {
  return (
    <path
      d="M23 56 C20 40 25 22 37 13 C45 7 52 5.5 60 5.5 C68 5.5 75 7 83 13 C95 22 100 40 97 56 C96 59 94 61.5 91 63 L29 63 C26 61.5 24 59 23 56 Z"
      fill={hair.base}
      stroke={HAIR_INK}
      strokeWidth="2.7"
      strokeLinejoin="round"
    />
  );
}

function curlyCloud(hair: HairColors) {
  // Round bumps around the outside, then a plain centre fill hides inner seams.
  const bumps: [number, number, number][] = [
    [60, 14, 12.5],
    [45, 16, 12.5],
    [75, 16, 12.5],
    [31, 25, 13],
    [89, 25, 13],
    [21, 40, 13],
    [99, 40, 13],
    [15, 58, 13],
    [105, 58, 13],
    [20, 76, 13],
    [100, 76, 13],
    [30, 91, 12.5],
    [90, 91, 12.5],
    [45, 102, 12],
    [75, 102, 12],
    [60, 106, 12],
  ];
  return (
    <>
      {bumps.map(([cx, cy, r]) => (
        <circle
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r={r}
          fill={hair.base}
          stroke={HAIR_INK}
          strokeWidth="2.4"
        />
      ))}
      <ellipse cx="60" cy="60" rx="41" ry="43" fill={hair.base} />
      <Coil cx={15} cy={49} r={5.2} color={hair.shade} width={2} opacity={0.62} />
      <Coil cx={17.6} cy={69} r={5.4} color={hair.light} width={2} flip opacity={0.9} />
      <Coil cx={26} cy={88} r={5} color={hair.shade} width={2} flip opacity={0.6} />
      <Coil cx={42} cy={101} r={5} color={hair.light} width={2} opacity={0.9} />
      <Coil cx={105} cy={49} r={5.2} color={hair.shade} width={2} flip opacity={0.62} />
      <Coil cx={102.4} cy={69} r={5.4} color={hair.light} width={2} opacity={0.9} />
      <Coil cx={94} cy={88} r={5} color={hair.shade} width={2} opacity={0.6} />
      <Coil cx={78} cy={101} r={5} color={hair.light} width={2} flip opacity={0.9} />
      <Coil cx={30} cy={29} r={5} color={hair.light} width={2} flip opacity={0.9} />
      <Coil cx={90} cy={29} r={5} color={hair.light} width={2} opacity={0.9} />
      {/* Warm highlight arcs on the top-left bumps, as if one light sits there. */}
      <path
        d="M33 27 C35.4 19 42.6 14.6 50 14.8 M24 42 C26 35.6 30 31 35 28.6 M59 7.8 C64 6.4 69 7.8 72.6 11.4"
        fill="none"
        stroke={hair.light}
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.95"
      />
    </>
  );
}

export function HairBack({ style, hair }: { style: HairStyleId; hair: HairColors }) {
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
    opacity: 0.42,
  };
  const deep = {
    fill: "none",
    stroke: hair.deep,
    strokeLinecap: "round" as const,
    opacity: 0.55,
  };

  /* ----------------------------- male ----------------------------- */

  if (style === "buzz") {
    return (
      <path
        d="M29 56 C26.4 45 27.4 32.6 33.6 23.2 C39.6 14.4 49.6 10.6 60 10.6 C70.4 10.6 80.4 14.4 86.4 23.2 C92.6 32.6 93.6 45 91 56 C90 59.4 88 62 85 63.4 L35 63.4 C32 62 30 59.4 29 56 Z"
        {...base}
        strokeWidth="2.6"
      />
    );
  }

  if (style === "short" || style === "side-part" || style === "swept" || style === "textured") {
    return (
      <>
        <ShortCap hair={hair} />
        {style === "swept" ? (
          <path
            d="M33 37 C28 27 31.6 14.6 42 8.4 C50 3.6 62 2.4 72 5.2 C84 8.4 93 16.6 96 27.6 C87 17 75 13.4 63.4 15.8 C51 18.4 40.8 26 35.4 37.4 Z"
            {...base}
            strokeWidth="2.6"
          />
        ) : null}
      </>
    );
  }

  if (style === "slick") {
    return (
      <path
        d="M27.6 56 C24.6 44 26 29 33.6 19.6 C40 12.2 49.6 9.8 60 9.8 C70.4 9.8 80 12.2 86.4 19.6 C94 29 95.4 44 92.4 56 C91.4 60 88.6 62.6 85 63.8 L35 63.8 C31.4 62.6 28.6 60 27.6 56 Z"
        {...base}
      />
    );
  }

  if (style === "spiky" || style === "mohawk") {
    return (
      <path
        d="M30.4 56 C27.6 44 30.6 29.6 39 20.6 C46 13.6 52.6 11.4 60 11.4 C67.4 11.4 74 13.6 81 20.6 C89.4 29.6 92.4 44 89.6 56 C88.4 60 86 62.6 82.6 63.8 L37.4 63.8 C34 62.6 31.6 60 30.4 56 Z"
        {...base}
      />
    );
  }

  if (style === "curly-top") {
    return (
      <path
        d="M29 55 C26 42 31 27.6 42 22 C50 18.4 70 18.4 78 22 C89 27.6 94 42 91 55 C90 59 87.6 62 84 63.4 L36 63.4 C32.4 62 30 59 29 55 Z"
        {...base}
      />
    );
  }

  if (style === "wavy-short") {
    return (
      <>
        <path
          d="M27.6 56 C24 42 28 24 39 14.6 C46 8.2 53 6 60 6 C67 6 74 8.2 81 14.6 C92 24 96 42 92.4 56 C91.4 60 88.6 62.6 85 63.8 L35 63.8 C31.4 62.6 28.6 60 27.6 56 Z"
          {...base}
        />
        <path
          d="M31 41 C25.6 45.4 25.4 52.6 28.8 57.6 C31 60.4 30.2 63 26.8 63.8 C33.6 66.8 39 61 36.4 55.2 C34 50 35.4 44.8 38.8 41.8 Z"
          {...base}
          strokeWidth="2.4"
        />
        <path
          d="M31 41 C25.6 45.4 25.4 52.6 28.8 57.6 C31 60.4 30.2 63 26.8 63.8 C33.6 66.8 39 61 36.4 55.2 C34 50 35.4 44.8 38.8 41.8 Z"
          {...base}
          strokeWidth="2.4"
          transform={MIRROR}
        />
      </>
    );
  }

  if (style === "dreadlocks") {
    const loc = (d: string, shine: string, twist: string) => (
      <g>
        <path d={d} {...base} strokeWidth="2.4" />
        <path d={shine} {...highlight} strokeWidth="2.2" opacity="0.95" />
        <path d={twist} {...deep} strokeWidth="1.7" />
      </g>
    );
    const outer = loc(
      "M31 41 C20.6 47 14 61 13.8 75 C13.6 83 18.4 87.6 23 84.2 C27 81.2 26.2 76 26.6 71 C27.6 62 33 53 41 46 Z",
      "M28 46 C20.6 53 17.6 63 17.4 74",
      "M22.8 58 C25 59.4 27.2 59 29.2 57.4 M18.6 68 C21 69.2 23.4 68.6 25.6 67 M18.8 79 C20.8 79.8 22.8 79.4 24.6 78",
    );
    const mid = loc(
      "M34 43 C26 53 21.6 66 21.8 80 C22 89 26.6 94.6 32 92.2 C37 90 37.6 84 34.6 79.6 C34.4 71 38 60 45 51 Z",
      "M31 49 C25.6 57 24.2 68 25 79",
      "M29.8 55 C32 56.4 34 55.8 35.8 54.4 M25.4 65.6 C27.8 66.6 30 66 32 64.4 M24 77 C26.2 77.6 28 76.8 29.8 75.2 M27.6 88.6 C29.4 87.8 30.8 86.2 31.6 84.2",
    );
    const inner = loc(
      "M36 45 C31 57 29.4 72 30.6 86 C31 94 35.6 99.4 40.4 96.8 C45 94.4 44.6 88.4 41 84.6 C39.6 75 42 62 47 52 Z",
      "M35 51 C32 61 32 73 33.6 85",
      "M34 58 C36 59.4 38 58.8 39.8 57.2 M31.8 69 C33.8 70 35.8 69.4 37.6 68 M32.4 81 C34.4 81.6 36.2 81 37.8 79.6",
    );
    return (
      <g>
        <path
          d="M31 51 C28 32 39 12.6 60 11.8 C81 12.6 92 32 89 51 C87 57 82 62 77 64 L43 64 C38 62 33 57 31 51 Z"
          {...base}
        />
        {outer}
        {mid}
        {inner}
        <g transform={MIRROR}>
          {outer}
          {mid}
          {inner}
        </g>
      </g>
    );
  }

  /* ---------------------------- female ---------------------------- */

  if (style === "long") {
    return (
      <g>
        <path
          d="M60 11 C38 11 24 27 23 51 C22 72 20 92 21.6 111 C28 118 38 116 43 108 L77 108 C82 116 92 118 98.4 111 C100 92 98 72 97 51 C96 27 82 11 60 11 Z"
          {...base}
          strokeWidth="2.4"
        />
        <path d="M27.6 56 C24.6 74 23.6 93 25.4 106" {...highlight} strokeWidth="2.3" opacity="0.9" />
        <path d="M92.4 56 C95.4 74 96.4 93 94.6 106" {...highlight} strokeWidth="2.4" opacity="0.8" />
        <path d="M32 62 C29.4 78 29 94 31 106 M88 62 C90.6 78 91 94 89 106" {...ink} strokeWidth="1.7" />
      </g>
    );
  }

  if (style === "waves") {
    return (
      <g>
        <path
          d="M60 8 C42 8 26 22 22 43 C13 52 10 66 15 79 C10 92 15 108 26 116 C34 122 46 121 52 112 L68 112 C74 121 86 122 94 116 C105 108 110 92 105 79 C110 66 107 52 98 43 C94 22 78 8 60 8 Z"
          {...base}
        />
        <path
          d="M22 52 C16 60 16.4 71 20.6 81 C16.4 91 19.6 103 28 110 M98 52 C104 60 103.6 71 99.4 81 C103.6 91 100.4 103 92 110"
          {...highlight}
          strokeWidth="2.4"
          opacity="0.85"
        />
        <path
          d="M26 59 C21 67 23 77 27 86 C24 95 27 104 33 109 M94 59 C99 67 97 77 93 86 C96 95 93 104 87 109"
          {...ink}
          strokeWidth="1.7"
          opacity="0.5"
        />
      </g>
    );
  }

  if (style === "curls") {
    const bumps: [number, number, number][] = [
      [60, 18, 13],
      [41, 22, 14],
      [79, 22, 14],
      [25, 36, 14],
      [95, 36, 14],
      [17, 57, 14],
      [103, 57, 14],
      [19, 78, 14],
      [101, 78, 14],
      [29, 96, 13],
      [91, 96, 13],
      [45, 105, 12],
      [75, 105, 12],
      [60, 108, 12],
    ];
    return (
      <g>
        {bumps.map(([cx, cy, r]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill={hair.base} stroke={HAIR_INK} strokeWidth="2.4" />
        ))}
        <ellipse cx="60" cy="63" rx="42" ry="45" fill={hair.base} />
        <Coil cx={16} cy={52} r={6} color={hair.shade} width={2.1} opacity={0.6} />
        <Coil cx={15} cy={76} r={6.4} color={hair.light} width={2.1} flip opacity={0.9} />
        <Coil cx={29} cy={96} r={6} color={hair.shade} width={2.1} flip opacity={0.6} />
        <Coil cx={46} cy={107} r={5.4} color={hair.light} width={2} opacity={0.9} />
        <Coil cx={104} cy={52} r={6} color={hair.shade} width={2.1} flip opacity={0.6} />
        <Coil cx={105} cy={76} r={6.4} color={hair.light} width={2.1} opacity={0.9} />
        <Coil cx={91} cy={96} r={6} color={hair.shade} width={2.1} opacity={0.6} />
        <Coil cx={74} cy={107} r={5.4} color={hair.light} width={2} flip opacity={0.9} />
        <Coil cx={34} cy={28} r={6} color={hair.light} width={2.1} opacity={0.92} />
        <Coil cx={86} cy={28} r={6} color={hair.light} width={2.1} flip opacity={0.92} />
        <path
          d="M42 17 C48 10.6 58 9 66 11 M23 42 C24.6 36 28.6 31 34 28.6 M78 10.6 C84 12 88.6 15.6 91 20.4"
          {...highlight}
          strokeWidth="2.3"
          opacity="0.92"
        />
      </g>
    );
  }

  if (style === "bob") {
    return (
      <g>
        <path
          d="M60 10 C37 10 24 26 24.6 49 C25 65 27 79 34 85 C42 90 50 84 52 77 L68 77 C70 84 78 90 86 85 C93 79 95 65 95.4 49 C96 26 83 10 60 10 Z"
          {...base}
          strokeWidth="2.4"
        />
        <path
          d="M29 44 C26 54 26 66 29.6 76 M91 44 C94 54 94 66 90.4 76"
          {...highlight}
          strokeWidth="2.3"
          opacity="0.82"
        />
      </g>
    );
  }

  if (style === "pixie") {
    return (
      <path
        d="M36 57 C38 69 46 77 60 78 C74 77 82 69 84 57 L86 48 L34 48 Z"
        {...base}
        strokeWidth="2.3"
      />
    );
  }

  if (style === "ponytail") {
    return (
      <g>
        <path d="M34 46 C32 26 44 11 60 11 C76 11 88 26 86 46 L85 58 L35 58 Z" {...base} />
        <path
          d="M75 15 C83 4.6 98 5.6 104.6 15 C110 23 108 37 103.6 49 C99 62 104 75 100 88 C96.6 99 86 104.6 79.4 98.6 C73 93 73.6 83.6 81.4 80 C88 76.8 89.6 67.6 86 56.6 C82.6 47.6 78.6 39.6 73.6 33 Z"
          {...base}
          strokeWidth="2.4"
        />
        <path
          d="M84 14 C94 13 101 20 102.6 30 C104.4 40 99.6 50 98.6 60 C97 72 100.6 82 96.6 92"
          {...highlight}
          strokeWidth="2.3"
          opacity="0.95"
        />
        <path d="M88.6 20.6 C93.4 25.4 95.4 33 94 41" {...highlight} strokeWidth="1.9" opacity="0.8" />
        <path
          d="M91 18 C98 22 102 30 100.6 40 C99 50 93 58 92.6 68 C92 78 95 86 91 94"
          {...deep}
          strokeWidth="1.7"
        />
      </g>
    );
  }

  if (style === "bun" || style === "space-buns") {
    return (
      <path
        d="M35 47 C32.6 27 44.6 13 60 13 C75.4 13 87.4 27 85 47 L84 58 L36 58 Z"
        {...base}
      />
    );
  }

  if (style === "low-bun") {
    return (
      <g>
        <path
          d="M34 47 C32 27 44 12 60 12 C76 12 88 27 86 47 C86 58 84 68 80 74 L40 74 C36 68 34 58 34 47 Z"
          {...base}
        />
        {/* Low chignon resting beside the neck. */}
        <path
          d="M82 84 C89 79.6 101 80 106 87 C111 94 108 104 100 107 C92 110 82 106 79.6 98.6 C78 93 79 87.6 82 84 Z"
          {...base}
          strokeWidth="2.4"
        />
        <path
          d="M86 90 C90 84.6 99 85 103 90.4 M96 87 C101 90 103 97 99.6 102"
          {...highlight}
          strokeWidth="2.4"
          opacity="0.92"
        />
        <path
          d="M88.6 98 C87.6 93 92 88.6 97 90 C101 91 102 96 98.6 99 C96 101 92.6 99.6 92.6 96.6"
          {...deep}
          strokeWidth="1.9"
        />
      </g>
    );
  }

  if (style === "braids") {
    return (
      <path
        d="M60 10.4 C44 10.4 32 20 28.6 40 C27.4 49 29 58 32.6 64.6 L87.4 64.6 C91 58 92.6 49 91.4 40 C88 20 76 10.4 60 10.4 Z"
        {...base}
      />
    );
  }

  if (style === "twin-braids") {
    return (
      <path
        d="M34 47 C32 27 44 12 60 12 C76 12 88 27 86 47 C85 56 82 63 79 67 L41 67 C38 63 35 56 34 47 Z"
        {...base}
      />
    );
  }

  if (style === "afro") {
    return <>{curlyCloud(hair)}</>;
  }

  return null;
}
