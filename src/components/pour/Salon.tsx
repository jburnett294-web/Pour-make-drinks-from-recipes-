import { locks } from "./hairStrokes";
import { PortraitHair, hasPortraitHair } from "./PortraitHair";
import { hairPack } from "./hairPack";
import { useId, type CSSProperties, type ReactNode } from "react";
import { hairColorFor, skinColorFor, type BartenderLook, type HairStyleId } from "@/lib/bartender";
import { mixHex as mix } from "./bartenderHairCore";

// Each drawing is built once. Individual portraits supply their own color and light.
const ink = "var(--hair-ink)",
  dark = "var(--hair-dark)",
  base = "var(--hair-base)",
  gloss = "var(--hair-gloss)",
  glint = "var(--hair-glint)",
  mass = "var(--hair-mass)",
  fade = "var(--hair-fade)",
  root = "var(--hair-root)";
function paint(d: string, fill = mass, weight = 1.08) {
  return <path d={d} fill={fill} stroke={weight ? ink : "none"} strokeWidth={weight} />;
}
function fine(d: string, weight = 0.54, color = ink, opacity = 1) {
  return <path d={d} fill="none" stroke={color} strokeWidth={weight} opacity={opacity} />;
}
function at(node: ReactNode, x: number, y: number, r = 0, s = 1, h = s) {
  return <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s} ${h})`}>{node}</g>;
}
function mirror(node: ReactNode) {
  return <g transform="translate(120 0) scale(-1 1)">{node}</g>;
}
function pair(node: ReactNode) {
  return (
    <>
      {node}
      {mirror(node)}
    </>
  );
}

// A section gives the lit and shaded edges at one bend of a lock.
// Interpolating between the two edges keeps shadows and glints on the same curve.
type Point = [number, number];
type Section = Point | [number, number, number, number];
const fmt = (v: number) => Math.round(v * 100) / 100;
function spline(points: Point[]) {
  let d = "";
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!,
      b = points[i + 1]!,
      p = points[i - 1] ?? a,
      q = points[i + 2] ?? b;
    d +=
      "C" +
      fmt(a[0] + (b[0] - p[0]) / 6) +
      " " +
      fmt(a[1] + (b[1] - p[1]) / 6) +
      " " +
      fmt(b[0] - (q[0] - a[0]) / 6) +
      " " +
      fmt(b[1] - (q[1] - a[1]) / 6) +
      " " +
      b.join(" ");
  }
  return d;
}
function lock(rows: Section[], shine: number | number[] = 0, weight = 0.83) {
  const edge = (f: number, i: number): Point => {
    const row = rows[i]!;
    const [x, y, u = x, v = y] = row;
    return [fmt(x + (u - x) * f), fmt(y + (v - y) * f)];
  };
  const band = (a: number[], b: number[]) => {
    const out = rows.map((_, i) => edge(a[i % a.length]!, i)),
      back = rows.map((_, i) => edge(b[i % b.length]!, i)).reverse();
    return "M" + out[0]!.join(" ") + spline(out) + "L" + back[0]!.join(" ") + spline(back) + "Z";
  };
  const lights = (typeof shine === "number" ? [shine] : shine)
    .filter((i) => i > 0)
    .map((i) => {
      const pos = (u: number, t: number) => {
        const [x, y] = edge(u, i),
          [a, b] = edge(u, i + (t > 0 ? 1 : -1));
        return fmt(x + (a - x) * Math.abs(t)) + " " + fmt(y + (b - y) * Math.abs(t));
      };
      return (
        "M" +
        pos(0.09, 0.28) +
        "Q" +
        pos(0.02, 0) +
        " " +
        pos(0.18, -0.45) +
        "L" +
        pos(0.15, -0.08) +
        " " +
        pos(0.26, -0.27) +
        " " +
        pos(0.24, -0.02) +
        " " +
        pos(0.36, -0.11) +
        " " +
        pos(0.33, 0.11) +
        " " +
        pos(0.46, 0.04) +
        " " +
        pos(0.3, 0.26) +
        " " +
        pos(0.24, 0.14) +
        " " +
        pos(0.16, 0.4) +
        " " +
        pos(0.18, 0.14) +
        "Z"
      );
    })
    .join("");
  return (
    <g>
      {paint(band([0], [1]), mass, weight)}
      <path d={band([0.73, 0.62, 0.8, 0.69], [1])} fill={root} opacity=".64" />
      <path d={band([0.14, 0.055, 0.12], [0.18, 0.42, 0.24, 0.34])} fill={gloss} opacity=".19" />
      <path
        d={
          band([0.82, 0.76, 0.89], [0.82, 0.817, 0.91]) +
          band([0.56, 0.52, 0.47, 0.61], [0.56, 0.52, 0.524, 0.61])
        }
        fill={ink}
        opacity=".62"
      />
      {lights && <path d={lights} fill={glint} opacity=".48" />}
      <path
        d={band([0.12, 0.08, 0.11, 0.09], [0.12, 0.121, 0.11, 0.111])}
        fill={glint}
        opacity=".56"
      />
    </g>
  );
}
function cut(front: ReactNode, back: ReactNode = null) {
  return { front, back };
}

const full = (
  <>
    {paint(
      "M33.8 60C24 51 22 33 32 22Q43 10 60 11C83 11 104 31 86 60Q85 42 78 34C70 30 47 29 40 35Q36 39 33.8 60Z",
      dark,
    )}
    {pair(paint("M34 59Q23 46 28 27L40 26Q33 41 34 59Z", base, 0.65))}
  </>
);
// Loose, uneven curls blend together at the roots. Their open edges face out.
const ring = (
  <>
    {paint("M-7 4C-12 -2 -6 -8 -2 -7C5 -11 12 -2 7 4Q6 8 1 8Q-4 9 -7 4Z", mass, 0.88)}
    {paint(
      "M-7 4Q-11 -3 -3 -6Q-6 -3 -6 0C-4 -5 5 -6 5 1Q3 -3 0 -1C-4 1 -1 6 4 4Q2 8 -4 6L-3 7Q3 10 7 4Q1 13 -7 4",
      root,
      0,
    )}
    {paint("M-7 0Q-6 -7 1 -7Q6 -7 7 -2Q2 -8 -3 -4L-2 -5L-5 -2L-4 -4Z", gloss, 0)}
    {fine("M-5 2C-6 -4 3 -7 5 -1Q6 3 2 3Q-1 2 1 0M-5 3Q-3 8 5 6", 0.55)}
    {fine("M-2 -5Q0 -6 2 -5M-3 0Q-2 -2 0 -2", 0.6, glint, 0.6)}
  </>
);
type Tuft = [number, number, number, number, number?];
function cluster(spots: Tuft[]) {
  return spots.map(([x, y, angle, r, h], i) => (
    <g key={i}>{at(ring, x, y, angle, i % 3 === 1 ? -r : r, h ?? r)}</g>
  ));
}
const pixie = cut(
  <>
    {full}
    {lock(
      [
        [80, 34],
        [93, 28, 80, 21],
        [69, 8, 67, 33],
        [46, 14, 52, 40],
        [24, 32, 35, 43],
        [20, 38],
      ],
      [2, 3],
    )}
    {lock(
      [
        [74, 30],
        [80, 15, 62, 34],
        [53, 9, 48, 35],
        [30, 21, 38, 39],
        [26, 46, 35, 47],
        [36, 55],
      ],
      2,
    )}
    {lock(
      [
        [76, 23],
        [62, 12, 65, 33],
        [42, 22, 53, 41],
        [35, 37, 47, 45],
        [33, 45],
      ],
      2,
    )}
    {lock(
      [
        [67, 29],
        [80, 16, 74, 32],
        [94, 31, 83, 40],
        [94, 43, 90, 47],
        [98, 49],
      ],
      2,
    )}
    {lock(
      [
        [69, 23],
        [58, 17, 63, 33],
        [47, 28, 57, 40],
        [46, 43],
      ],
      2,
      0.62,
    )}
    {lock(
      [
        [80, 28],
        [90, 31, 80, 40],
        [90, 47, 85, 52],
        [82, 58],
      ],
      1,
      0.72,
    )}
    {fine(
      "M49 19Q27 22 27 37M67 17Q63 5 50 7M43 38Q40 47 29 47M89 28Q100 34 97 42M87 46Q90 53 81 56",
    )}
  </>,
  pair(paint("M27 44Q24 55 32 69Q36 73 34 76L39 74Q38 78 46 81L46 42Z", dark)),
);

const cleanSides = (
  <>
    {pair(
      <>
        {paint("M34 58Q32 54 30 56Q24 36 35 25L45 27Q35 33 34 58Z", fade, 0.85)}
        {fine("M30 44Q31 38 34 35M33 45L33 50", 0.45, gloss, 0.5)}
      </>,
    )}
  </>
);
const buzz = cut(
  <>
    {paint("M32 45Q30 19 60 18Q90 19 88 45L80 38Q63 36 41 38Z", fade, 0.84)}
    {pair(
      <>
        {fine("M33 36Q39 23 55 23M39 34Q44 27 57 27M46 34Q49 31 58 31", 0.66, gloss, 0.4)}
        {fine("M41 38Q51 36 60 37M35 41L32 46", 0.66)}
      </>,
    )}
  </>,
);
const mensHalo = cut(
  <>
    {cluster([
      [33, 41, 0, 0.92],
      [38, 30, 33, 1.12],
      [46, 27, -41, 1.04],
      [59, 30, 15, 1.17],
      [70, 26, -50, 1.2],
      [80, 32, 32, 0.89],
      [88, 39, 3, 1],
    ])}
    {fine("M44 31Q48 44 53 37M39 41Q35 39 36 47M76 36Q79 42 83 42")}
  </>,
  <>
    {paint("M20 52Q14 11 60 11Q107 8 101 56L83 71L32 68Z", root)}
    {pair(
      cluster([
        [27, 53, 5, 0.91],
        [24, 43, 56, 1.07],
        [27, 31, 13, 1.03],
        [34, 22, 14, 1.15],
        [43, 16, 36, 1.05],
        [51, 15, 12, 1.02],
        [41, 23, 48, 1.1],
        [57, 22, -13, 1.22],
      ]),
    )}
    {at(ring, 60, 12, -12, 1.21)}
  </>,
);

const highlights: Partial<Record<HairStyleId, ReturnType<typeof cut>>> = {
  "buzz-cut": buzz,
  afro: mensHalo,
  "auburn-pixie": pixie,
};

function templeOffset(look: BartenderLook) {
  const offset = {
    round: 3,
    peach: 2,
    heart: 2.5,
    square: 1,
    sculpt: 1,
    long: -1,
    diamond: -0.5,
    soft: 1,
    taper: 0.5,
    oval: 0,
  }[look.face];
  return offset + ((look.width ?? 50) - 50) * 0.039;
}

export function Salon({ look, back }: { look: BartenderLook; back: boolean }) {
  const id = "cut" + useId().replace(/\W/g, "");
  const hair = look.hair;
  if (hasPortraitHair(hair)) return <PortraitHair look={look} back={back} />;

  const lines = locks[hair];
  if (lines) {
    const color = hairColorFor(look);
    const tones = [
      mix(color, "#080509", 0.95),
      mix(color, "#0d090c", 0.45),
      color,
      mix(color, "#ffbf90", 0.16),
      mix(color, "#ffdebb", 0.48),
    ];
    const width = templeOffset(look);
    const scale =
      (hair === "crew-cut" ? 0.794 : hair === "long-flow" ? 0.8 : 0.807) + width * 0.014;
    const long = hair === "long-flow" || hair === "medium-wavy";
    const tall = [
      "man-bun",
      "messy-waves",
      "curly-top",
      "short-spiky",
      "medium-wavy",
      "curtain-fringe",
      "quiff",
    ].includes(hair);
    const y = 33;
    const design = (
      <>
        {" "}
        <defs>
          <clipPath id={id}>
            <path d={lines[0]} />
          </clipPath>
        </defs>
        <path
          d={lines[0]}
          fill={tones[0]}
          stroke={tones[0]}
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
        <g clipPath={"url(#" + id + ")"}>
          {lines.slice(1).map((d, i) => (
            <path key={i} d={d} fill={tones[i + 1]} fillRule="evenodd" />
          ))}
        </g>
      </>
    );
    return (
      <g
        data-hair-layer={back ? "back" : "front"}
        transform={`translate(60 ${y}) scale(${scale} ${tall ? 0.55 : 0.635})`}
      >
        {back ? (
          <>
            {" "}
            <g
              transform="translate(-42 -31) scale(.475 .494)"
              stroke={tones[0]}
              strokeWidth="3.1"
              fill={tones[1]}
            >
              <path d="M16 141Q1 31 88 22Q175 31 160 141Q124 127 88 127Q52 127 16 141Z" />
              {long ? hairPack[hair].back : hairPack[hair].front}
            </g>
            {hair === "long-flow" && design}
          </>
        ) : (
          <>
            <g stroke={tones[0]} strokeWidth={1.25} fill={tones[1]} strokeLinejoin="round">
              <path d="M-36 12Q-36 29 -32 37Q-32 19 -27 9L-32 2Z M36 12Q36 29 32 37Q32 19 27 9L32 2Z" />
            </g>
            {hair === "long-flow" ? (
              <>
                <defs>
                  <clipPath id={id + "fringe"}>
                    <path d="M-80 -80H80V28H-80Z" />
                  </clipPath>
                </defs>
                <g clipPath={"url(#" + id + "fringe)"}>{design}</g>
              </>
            ) : (
              design
            )}
          </>
        )}
      </g>
    );
  }
  const layers = hairPack[hair],
    brush = highlights[hair];
  const shape = back ? layers.back : layers.front;
  const close = hair === "buzz-cut";
  const wide = hair === "afro";
  const vertical = back ? 0.525 : close ? 0.444 : 0.471;
  const lift = back ? 0 : close ? -4 : -1;
  const art = (
    <>
      {!back && !wide && (close ? at(cleanSides, 0, 6, 0, 1, 0.89) : cleanSides)}
      <g transform={`translate(16.88 ${lift}) scale(.49 ${vertical})`}>
        <defs>
          <clipPath id={id + "shape"}>{shape}</clipPath>
        </defs>
        <g stroke={ink} strokeWidth={back ? 3.3 : 2.6} fill={back ? dark : mass}>
          {shape}
        </g>
        <g clipPath={"url(#" + id + "shape)"}>
          <g transform={`scale(${1 / 0.49} ${1 / vertical}) translate(-16.88 ${-lift})`}>
            {back ? (
              <>
                {brush?.back}
                {brush?.front}
              </>
            ) : (
              brush?.front
            )}
          </g>
          {!close && (
            <g fill="none" stroke="#fff0d7" strokeLinecap="round">
              {back ? (
                <path
                  d="M45 75 Q49 39 82 31M59 88 Q66 48 98 40M128 67 Q143 91 139 125M39 119 Q40 147 50 163"
                  opacity=".22"
                  strokeWidth="2.2"
                />
              ) : (
                <>
                  <path d="M42 83 Q56 52 82 47" opacity=".25" strokeWidth="2.3" />
                  <path d="M99 44 Q127 48 140 75" opacity=".18" strokeWidth="2" />
                </>
              )}
            </g>
          )}
        </g>
      </g>
    </>
  );
  const b = hairColorFor(look),
    skin = skinColorFor(look),
    outline = mix(b, "#0c0609", 0.91);
  const palette = {
    "--hair-base": b,
    "--hair-ink": outline,
    "--hair-skin": skin,
    "--hair-dark": mix(b, outline, 0.44),
    "--hair-root": mix(b, outline, 0.73),
    "--hair-gloss": mix(b, "#ffc99c", 0.48),
    "--hair-glint": mix(b, "#ffe3c0", 0.65),
    "--hair-mass": "url(#" + id + "m)",
    "--hair-fade": "url(#" + id + "f)",
  } as CSSProperties;
  const sx = 1 + Math.min(3, templeOffset(look)) * 0.019;
  return (
    <g
      data-hair-layer={back ? "back" : "front"}
      style={palette}
      transform={`translate(60 0) scale(${sx} 1) translate(-60 0)`}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <linearGradient id={id + "m"} x1="0" y1="0" x2=".14" y2="1">
          <stop stopColor={mix(b, "#f9b888", 0.16)} />
          <stop offset=".4" stopColor={mix(b, "#ffab77", 0.055)} />
          <stop offset=".76" stopColor={b} />
          <stop offset="1" stopColor={mix(b, outline, 0.4)} />
        </linearGradient>
        <linearGradient id={id + "f"} x1="0" y1="0" x2="0" y2="1">
          <stop offset=".38" stopColor={mix(b, outline, 0.58)} />
          <stop offset=".66" stopColor={b} />
          <stop offset="1" stopColor={mix(b, skin, 0.66)} />
        </linearGradient>
      </defs>
      {art}
    </g>
  );
}
