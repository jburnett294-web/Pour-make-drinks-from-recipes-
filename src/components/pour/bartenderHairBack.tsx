// Back layer of the flat cartoon hair: skull caps, long hair behind the
// shoulders, ponytails, buns, braids and the big curly silhouettes.

import type { HairStyleId } from "@/lib/bartender";

import { Coil, HAIR_INK, type HairColors } from "./bartenderHairCore";

const MIRROR = "translate(120 0) scale(-1 1)";

function ShortCap({ hair }: { hair: HairColors }) {
  return (
    <path
      d="M31 53 C28 34 39 14 60 13 C81 14 92 34 89 53 C88.4 56 86.8 58.6 84.6 60.4 L35.4 60.4 C33.2 58.6 31.6 56 31 53 Z"
      fill={hair.base}
      stroke={HAIR_INK}
      strokeWidth="2.4"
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
        d="M31 53 C28 34 39 16 60 15 C81 16 92 34 89 53 C88 57 86 60 84 61.6 L36 61.6 C34 60 32 57 31 53 Z"
        {...base}
      />
    );
  }

  if (style === "short" || style === "side-part" || style === "swept" || style === "textured") {
    return (
      <>
        <ShortCap hair={hair} />
        {style === "swept" ? (
          <path
            d="M48 22 C58 10 76 6 88 14 C95 19 96 30 92 40 C84 24 66 20 50 32 Z"
            {...base}
          />
        ) : null}
      </>
    );
  }

  if (style === "slick") {
    return (
      <path
        d="M31 52 C27.6 34 37 14 60 11.6 C83 10 94.4 28 90 51 C88.6 57 85 60 82 61.6 L38 61.6 C35 60 31.4 57 31 52 Z"
        {...base}
      />
    );
  }

  if (style === "spiky" || style === "mohawk") {
    return (
      <path
        d="M33 54 C30.6 36 40 18 60 17 C80 18 89.4 36 87 54 C86 57 84 60 81 61.6 L39 61.6 C36 60 34 57 33 54 Z"
        {...base}
      />
    );
  }

  if (style === "curly-top") {
    return (
      <path
        d="M33 53 C30 37 39 20 60 18 C81 20 90 37 87 53 C86 57 84 60 81 61.4 L39 61.4 C36 60 34 57 33 53 Z"
        {...base}
      />
    );
  }

  if (style === "wavy-short") {
    return (
      <>
        <path
          d="M31 53 C28 35 39 15 60 14 C81 15 92 35 89 53 C89 57 87 61 84 62.6 L36 62.6 C33 61 31 57 31 53 Z"
          {...base}
        />
        <path
          d="M29 40 C22.6 45.6 22.4 53 26 58 C28 60.8 27.4 63.4 24.6 64.2 C31 66.8 36 61.4 33.4 55.6 C31.4 50.6 33 45 36 42 Z"
          {...base}
          strokeWidth="2.2"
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
          d="M60 10 C38 10 24 24 22 45 C14.6 55 12.6 69 17.6 81 C13.6 93 19.6 105 29.6 109 C35 118 46 114 49.6 106 L70.4 106 C74 114 85 118 90.4 109 C100.4 105 106.4 93 102.4 81 C107.4 69 105.4 55 98 45 C96 24 82 10 60 10 Z"
          {...base}
          strokeWidth="2.4"
        />
        <path
          d="M26 50 C19 59 19 70 23 80 C19 91 23 102 32 106"
          {...highlight}
          strokeWidth="2.3"
          opacity="0.92"
        />
        <path
          d="M94 50 C101 59 101 70 97 80 C101 91 97 102 88 106"
          {...highlight}
          strokeWidth="2.4"
          opacity="0.85"
        />
        <path
          d="M31 58 C25 67 27 77 30 86 C27 95 30 103 36 106 M89 58 C95 67 93 77 90 86 C93 95 90 103 84 106"
          {...ink}
          strokeWidth="1.7"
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
