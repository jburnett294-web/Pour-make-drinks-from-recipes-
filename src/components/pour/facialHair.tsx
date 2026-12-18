// Detailed facial hair for the Pour bartender, drawn as pure vector art:
// an ink contour, soft lock ribbons and hundreds of fine tapered strands with
// highlights, glints and stray edge hairs. Every stroke is generated at
// runtime from guide curves, so the art stays sharp at any size.
import { useId, type ReactNode } from "react";
import type { FacialHairId } from "@/lib/bartender";
import { INK } from "./bartenderFace";
import { mixHex, type HairColors } from "./bartenderHair";
import { stroke } from "./hairLight";
import type { LockGuide } from "./strandArt";

export type HairPaint = { glow: string; honey: string };

type PaintPaths = Record<
  | "shade"
  | "clump"
  | "gap"
  | "deep"
  | "mid"
  | "light"
  | "bright"
  | "spec"
  | "wisps"
  | "wispHi",
  string
>;

// Build the paint layers once per curve set. Fine strands carry most of the
// detail; the wider ribbons underneath give the locks volume and soft light.
const paintCache = new Map<string, PaintPaths>();

const r1 = (n: number) => Math.round(n * 10) / 10;

function makeRandom(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let s = (h >>> 0) || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100003) / 100003;
  };
}

function sample([x0, y0, x1, y1, x2, y2, x3, y3]: LockGuide, t: number) {
  const a = 1 - t,
    b = a * a,
    c = t * t;
  const x = b * a * x0 + 3 * b * t * x1 + 3 * c * a * x2 + c * t * x3;
  const y = b * a * y0 + 3 * b * t * y1 + 3 * c * a * y2 + c * t * y3;
  const dx = b * (x1 - x0) + 2 * a * t * (x2 - x1) + c * (x3 - x2);
  const dy = b * (y1 - y0) + 2 * a * t * (y2 - y1) + c * (y3 - y2);
  const l = Math.hypot(dx, dy) || 1;
  return { x, y, nx: -dy / l, ny: dx / l, tx: dx / l, ty: dy / l };
}

function curveLength(curve: LockGuide) {
  let len = 0;
  let prev = sample(curve, 0);
  for (let i = 1; i <= 6; i++) {
    const p = sample(curve, i / 6);
    len += Math.hypot(p.x - prev.x, p.y - prev.y);
    prev = p;
  }
  return len;
}

// One short stray hair that leaves the end of a guide curve and tapers to a point.
function hairTip(
  curve: LockGuide,
  end: 0 | 1,
  lateral: number,
  width: number,
  extra: number,
  bend: number,
) {
  const p = sample(curve, end ? 0.995 : 0.005);
  const dir = end ? 1 : -1;
  const tx = p.tx * dir,
    ty = p.ty * dir;
  const bx = p.x + p.nx * lateral,
    by = p.y + p.ny * lateral;
  const half = width / 2;
  const lx = bx + p.nx * half,
    ly = by + p.ny * half;
  const rx = bx - p.nx * half,
    ry = by - p.ny * half;
  const tipX = bx + tx * extra + p.nx * bend,
    tipY = by + ty * extra + p.ny * bend;
  const mx = bx + tx * extra * 0.55,
    my = by + ty * extra * 0.55;
  const c1x = mx + p.nx * (half + bend * 0.2),
    c1y = my + p.ny * (half + bend * 0.2);
  const c2x = mx + p.nx * (bend - half * 0.2),
    c2y = my + p.ny * (bend - half * 0.2);
  return (
    "M" +
    r1(lx) +
    " " +
    r1(ly) +
    "Q" +
    r1(c1x) +
    " " +
    r1(c1y) +
    " " +
    r1(tipX) +
    " " +
    r1(tipY) +
    "Q" +
    r1(c2x) +
    " " +
    r1(c2y) +
    " " +
    r1(rx) +
    " " +
    r1(ry) +
    "Z"
  );
}

function buildPaint(
  curves: LockGuide[],
  w: number,
  length: number,
  spacing: number,
  seed: string,
): PaintPaths {
  const paint: PaintPaths = {
    shade: "",
    clump: "",
    gap: "",
    deep: "",
    mid: "",
    light: "",
    bright: "",
    spec: "",
    wisps: "",
    wispHi: "",
  };
  const rand = makeRandom(seed);
  curves.forEach((curve, i) => {
    const len = curveLength(curve);
    const small = len < 12;
    const scale = small ? 0.76 : 1;
    const sw = w * scale;
    const side = (i % 3 === 1 ? -1 : 1) * spacing * scale;
    const full = i % 3 === 0 || i % 2 === 0;
    const center = 0.34 + ((i * 11 + 1) % 19) * 0.016;

    // Soft shadow ribbons under the hair mass give volume without blur.
    paint.shade += stroke(curve, 0.5, 0.94, -1.9 * side, sw * (full ? 4.2 : 3.2));

    // Glossy clumps: a crisp light ribbon with a dark seam on one side and a
    // bright thread along its crown. They read as separate locks of hair.
    if (full) {
      const dir = side < 0 ? -1 : 1;
      const lat = 1.75 * side + (rand() - 0.5) * 0.4;
      const span = Math.min(0.92, Math.max(0.34, length * (1.9 + rand() * 0.8)));
      const cw = (0.5 + rand() * 0.38) * sw * 2.1;
      paint.clump += stroke(curve, center, span, lat, cw);
      paint.gap += stroke(
        curve,
        center,
        Math.min(0.96, span * 1.1),
        lat - dir * (cw * 0.52 + 0.22),
        0.26 + rand() * 0.1,
      );
      paint.spec += stroke(
        curve,
        center + 0.015,
        span * 0.72,
        lat + dir * cw * 0.16,
        0.18 + rand() * 0.14,
      );
    }
    // A dark seam along the guide line separates neighbouring locks.
    paint.gap += stroke(curve, 0.46, 0.88, 0.12 * side, sw * 0.42);

    // Dense, crisp fine strands combed along the lock. Their tone follows the
    // light band: deep gaps and shadow hairs, then bright hairs where it shines.
    const count = Math.max(6, Math.min(26, Math.round(len * 1.3)));
    const spread = 1.75 * spacing * scale;
    const hi = 2.05 * side;
    for (let j = 0; j < count; j++) {
      const lateral = (rand() * 2 - 1) * spread + (rand() - 0.5) * 0.24;
      const span = 0.16 + rand() * 0.4;
      const start = 0.02 + rand() * Math.max(0.01, 0.94 - span);
      const mid = Math.min(0.98, Math.max(0.02, start + span / 2));
      const fw = 0.15 + rand() * 0.17;
      const f = stroke(curve, mid, span, lateral, fw);
      const dOff = (lateral - hi) / (1.9 * spacing * scale);
      const dMid = (mid - center) / 0.3;
      const bright = Math.exp(-(dOff * dOff + dMid * dMid));
      const roll = rand();
      if (bright > 0.56) {
        if (roll < 0.44) paint.spec += f;
        else if (roll < 0.9) paint.bright += f;
        else paint.gap += f;
      } else if (roll < 0.2) paint.gap += f;
      else if (roll < 0.48) paint.deep += f;
      else if (roll < 0.78) paint.mid += f;
      else paint.light += f;
    }

    // Stray hairs that reach just past the contour so edges read as hair,
    // not as a cut-out sticker.
    if (len > 6 && rand() < 0.92) {
      const end: 0 | 1 = rand() < 0.55 ? 1 : 0;
      const lateral = (rand() * 2 - 1) * spacing * 1.1;
      const width = 0.16 + rand() * 0.22;
      const extra = 0.5 + rand() * 1.2;
      const bend = (rand() * 2 - 1) * 0.6;
      const tip = hairTip(curve, end, lateral, width, extra, bend);
      if (rand() < 0.22) paint.wispHi += tip;
      else paint.wisps += tip;
      if (rand() < 0.5) {
        const tip2 = hairTip(
          curve,
          end,
          lateral + (rand() - 0.5) * 0.8,
          width * 0.75,
          extra * (0.55 + rand() * 0.5),
          -bend * 0.8,
        );
        if (rand() < 0.25) paint.wispHi += tip2;
        else paint.wisps += tip2;
      }
    }
  });
  return paint;
}

function paintFor(
  key: string,
  curves: LockGuide[],
  w: number,
  length: number,
  spacing: number,
) {
  const id = `${key}|${w}|${length}|${spacing}`;
  const saved = paintCache.get(id);
  if (saved) return saved;
  const built = buildPaint(curves, w, length, spacing, key);
  paintCache.set(id, built);
  return built;
}

const mirrorCurve = ([a, b, c, d, e, f, g, h]: LockGuide): LockGuide => [
  120 - a,
  b,
  120 - c,
  d,
  120 - e,
  f,
  120 - g,
  h,
];
const bothCurves = (curves: LockGuide[]): LockGuide[] => [
  ...curves,
  ...curves.map(mirrorCurve),
];

function Painted({
  outline,
  hair,
  paint,
  width = 1.6,
  paintKey: cacheKey,
  curves,
  w = 0.62,
  length = 0.34,
  spacing = 0.85,
  children,
}: {
  outline: string;
  hair: HairColors;
  paint?: HairPaint | undefined;
  width?: number;
  paintKey?: string;
  curves?: LockGuide[];
  w?: number;
  length?: number;
  spacing?: number;
  children?: ReactNode;
}) {
  const id = "fh" + useId().replace(/\W/g, "");
  const glow = paint?.glow ?? mixHex(hair.base, "#ffdeb9", 0.47);
  const honey = paint?.honey ?? mixHex(hair.base, "#ffedcf", 0.67);
  const layers = curves ? paintFor(cacheKey ?? "", curves, w, length, spacing) : null;
  const deepStrand = mixHex(hair.deep, "#0b0506", 0.55);
  const midStrand = mixHex(hair.base, hair.deep, 0.22);
  const lightStrand = mixHex(hair.base, hair.light, 0.78);
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <path d={outline} clipRule="evenodd" />
        </clipPath>
        <linearGradient id={id + "g"} x1=".18" y1="0" x2=".82" y2="1">
          <stop offset="0" stopColor={mixHex(hair.base, hair.light, 0.5)} />
          <stop offset=".38" stopColor={hair.base} />
          <stop offset="1" stopColor={hair.deep} />
        </linearGradient>
      </defs>
      <path
        d={outline}
        fill={`url(#${id}g)`}
        fillRule="evenodd"
        stroke={INK}
        strokeWidth={width}
        strokeLinejoin="round"
      />
      <g clipPath={`url(#${id})`}>
        {children}
        {layers && (
          <g fillRule="nonzero">
            <path d={layers.shade} fill="#0f0509" opacity=".32" />
            <path d={layers.clump} fill={glow} opacity=".55" />
            <path d={layers.deep} fill={deepStrand} opacity=".78" />
            <path d={layers.mid} fill={midStrand} opacity=".82" />
            <path d={layers.gap} fill="#0b0506" opacity=".76" />
            <path d={layers.light} fill={lightStrand} opacity=".8" />
            <path d={layers.bright} fill={honey} opacity=".82" />
            <path d={layers.spec} fill="#fff2dc" opacity=".78" />
          </g>
        )}
      </g>
      {layers && (
        <g>
          <path d={layers.wisps} fill={mixHex(hair.base, hair.deep, 0.28)} opacity=".86" />
          <path d={layers.wispHi} fill={honey} opacity=".6" />
        </g>
      )}
      <path
        d={outline}
        fill="none"
        fillRule="evenodd"
        stroke={INK}
        strokeWidth={width}
        strokeLinejoin="round"
      />
    </g>
  );
}

function Both({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <g transform="translate(120 0) scale(-1 1)">{children}</g>
    </>
  );
}

// Classic moustache above the upper lip.
const MOUSTACHE =
  "M46.9 75.4C46.6 73.2 47.8 71.4 50 70.4C53.4 69 57.4 69.4 60 71.2C62.6 69.4 66.6 69 70 70.4C72.2 71.4 73.4 73.2 73.1 75.4C72 75.8 71 75.4 70 74.8C66.8 73.2 62.9 73.1 60 74.3C57.1 73.1 53.2 73.2 50 74.8C49 75.4 48 75.8 46.9 75.4Z";
const MOUSTACHE_CURVES: LockGuide[] = bothCurves([
  [60, 71.1, 56.6, 69.9, 52.2, 70.4, 48.4, 72.9],
  [60, 71.8, 57, 70.8, 52.8, 71.2, 49.2, 73.7],
  [60, 72.5, 57.4, 71.7, 53.4, 72.1, 50.2, 74.5],
  [60, 73.2, 57.8, 72.7, 54.2, 73, 51.4, 75.1],
  [59.6, 71.5, 56.4, 70.5, 52.4, 71, 48.8, 73.4],
  [58.6, 72.2, 55.6, 71.4, 52.6, 71.8, 49.8, 74.2],
  [57.4, 72.9, 54.6, 72.4, 52, 72.7, 50, 74.9],
  [60.4, 72, 57.6, 71, 53.8, 71.4, 50.4, 73.8],
]);

function Moustache({ hair, paint }: { hair: HairColors; paint?: HairPaint | undefined }) {
  const { light, deep } = hair;
  return (
    <Painted
      paintKey="moustache"
      outline={MOUSTACHE}
      hair={hair}
      paint={paint}
      width={1.3}
      curves={MOUSTACHE_CURVES}
      w={0.6}
      length={0.34}
      spacing={0.82}
    >
      <path
        d="M46.9 75.4C47.9 75.8 49 75.4 50 74.8C53.2 73.2 57.1 73.1 60 74.3L60 75C57 73.8 53.4 73.9 50.4 75.4C49 76.1 47.8 76.2 46.9 75.8Z"
        fill={deep}
        opacity=".5"
      />
      <path
        d="M49.4 73.1C51.4 71.6 54.4 71 57.4 71.5C55 71.9 52.8 72.7 51 74.1Z"
        fill={light}
        opacity=".45"
      />
    </Painted>
  );
}

const CHIN_MOUTH_HOLE =
  "M50.6 77.7A9.4 4.5 0 1 0 69.4 77.7A9.4 4.5 0 1 0 50.6 77.7Z";

export function FacialHairFront({
  style,
  hair,
  paint,
}: {
  style: FacialHairId;
  hair: HairColors;
  paint?: HairPaint | undefined;
}) {
  if (style === "none") return null;
  const { light, deep } = hair;

  if (style === "stubble") {
    return (
      <g>
        <path
          d="M33.6 58C34.6 73.6 44 86.4 60 86.8C76 86.4 85.4 73.6 86.4 58C81.4 70.6 71.4 76.6 60 76.6C48.6 76.6 38.6 70.6 33.6 58Z"
          fill={hair.base}
          opacity=".2"
        />
        <g fill={hair.base} opacity=".42">
          {[
            [47, 78.6], [50.4, 81.8], [54.2, 83.4], [58, 84.4], [62, 84.4], [65.8, 83.4], [69.4, 81.8], [72.8, 78.8],
            [51.6, 77.2], [55.4, 79.2], [59.4, 80.4], [63.4, 79.2], [67.4, 77.4],
            [78.8, 69.6], [81.2, 65.2], [41.2, 69.6], [38.8, 65.2],
          ].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="0.6" />
          ))}
        </g>
        <path
          d="M37.6 63.2l.4 1.5M38.6 66.4l.5 1.6M39.8 69.4l.6 1.5M41.2 72.4l.7 1.6M42.8 75.2l.8 1.5M44.6 77.8l.9 1.6M46.6 80.2l1 1.5M48.8 82.4l1.1 1.6M51.2 84.4l1.2 1.5M53.6 86.2l1.3 1.6M56.2 87.6l1.4 1.5M58.8 88.6l1.5 1.4M82.4 63.2l-.4 1.5M81.4 66.4l-.5 1.6M80.2 69.4l-.6 1.5M78.8 72.4l-.7 1.6M77.2 75.2l-.8 1.5M75.4 77.8l-.9 1.6M73.4 80.2l-1 1.5M71.2 82.4l-1.1 1.6M68.8 84.4l-1.2 1.5M66.4 86.2l-1.3 1.6M63.8 87.6l-1.4 1.5M61.2 88.6l-1.5 1.4M53.4 73.4l.2 1.1M55.8 73.8l.1 1M58.2 74l0 1M61.8 74l0 1M64.2 73.8l-.1 1M66.6 73.4l-.2 1.1M54.6 86.8l.6 1.3M57.2 87.8l.3 1.2M60 88.2l0 1.2M62.8 87.8l-.3 1.2M65.4 86.8l-.6 1.3"
          fill="none"
          stroke={hair.base}
          strokeWidth=".45"
          strokeLinecap="round"
          opacity=".55"
        />
        <path
          d="M40.6 68.4l.5 1.4M44.4 76.2l.7 1.4M49.6 82.8l.9 1.4M55.4 86.8l1 1.3M64.6 86.8l-1 1.3M70.4 82.8l-.9 1.4M75.6 76.2l-.7 1.4M79.4 68.4l-.5 1.4"
          fill="none"
          stroke={light}
          strokeWidth=".35"
          strokeLinecap="round"
          opacity=".4"
        />
      </g>
    );
  }

  if (style === "sideburns") {
    const burn =
      "M30.4 48.8C29.4 53.2 29.4 58.6 30.4 63.2C30.8 65.2 31.6 66.8 32.8 67.8C32.6 66.4 32.8 65 33.4 63.8C33.8 65.2 34.2 65.8 34.8 66C34.4 64.2 34.4 62.4 34.8 60.6C34.2 57 34.4 53.2 35.2 49.6C33.8 48.6 32 48.4 30.4 48.8Z" +
      "M89.6 48.8C90.6 53.2 90.6 58.6 89.6 63.2C89.2 65.2 88.4 66.8 87.2 67.8C87.4 66.4 87.2 65 86.6 63.8C86.2 65.2 85.8 65.8 85.2 66C85.6 64.2 85.6 62.4 85.2 60.6C85.8 57 85.6 53.2 84.8 49.6C86.2 48.6 88 48.4 89.6 48.8Z";
    return (
      <Painted
        paintKey="sideburns"
        outline={burn}
        hair={hair}
        paint={paint}
        width={1.35}
        curves={bothCurves([
          [31.6, 50.2, 30.8, 54.4, 31.0, 59.2, 32.2, 64.2],
          [32.6, 49.8, 32.0, 54.2, 32.2, 59.0, 33.0, 64.8],
          [33.6, 50.0, 33.2, 54.4, 33.4, 58.8, 34.0, 63.4],
          [31.8, 52.4, 31.2, 56.2, 31.6, 60.6, 32.7, 66.4],
        ])}
        w={0.48}
        length={0.42}
        spacing={0.7}
      >
        <Both>
          <path
            d="M31.4 50C30.6 54.4 30.6 59.6 31.6 64.4C32 65.8 32.4 66.6 32.8 67.2C32.8 65.6 33 64.4 33.4 63.4C33.8 64.4 34 65 34.4 65.4C34 63.6 34 61.8 34.4 60C33.8 56.6 34 53.2 34.6 50.2Z"
            fill={deep}
            opacity=".45"
          />
          <path
            d="M31.6 50.2C31 53.6 31 57.6 31.6 61.4C32 59 32.2 55.4 32.6 51.4Z"
            fill={light}
            opacity=".45"
          />
        </Both>
      </Painted>
    );
  }

  if (style === "moustache") return <Moustache hair={hair} paint={paint} />;

  if (style === "handlebar") {
    const outline =
      "M60 70.6C56.4 68.6 51.6 68.4 47.8 70.2C44.6 71.6 42.2 73.8 41.2 75.6C40.6 76.6 41.2 77.4 42.2 77.2C43.4 77 44.2 75.8 45.4 74.8C48.4 72.6 52.8 72 56.4 72.8C57.8 73.1 59 73.6 60 74.4C61 73.6 62.2 73.1 63.6 72.8C67.2 72 71.6 72.6 74.6 74.8C75.8 75.8 76.6 77 77.8 77.2C78.8 77.4 79.4 76.6 78.8 75.6C77.8 73.8 75.4 71.6 72.2 70.2C68.4 68.4 63.6 68.6 60 70.6Z";
    return (
      <Painted
        paintKey="handlebar"
        outline={outline}
        hair={hair}
        paint={paint}
        width={1.3}
        curves={bothCurves([
          [60, 70.9, 56.4, 69.2, 52.2, 69.5, 48.4, 71.4],
          [60, 71.6, 56.8, 70.0, 52.8, 70.3, 49.4, 72.2],
          [60, 72.3, 57.2, 70.9, 53.6, 71.2, 50.4, 73.2],
          [60, 73.0, 57.4, 71.8, 54.2, 72.1, 51.4, 74.2],
          [60, 73.7, 57.8, 72.8, 54.8, 73.1, 52.4, 75.2],
          [49.0, 72.0, 46.4, 73.6, 44.2, 75.4, 42.6, 76.8],
          [47.0, 71.0, 44.6, 72.4, 43.0, 74.4, 42.4, 76.4],
          [60, 71.3, 56.6, 69.6, 51.8, 69.8, 48.2, 71.8],
        ])}
        w={0.62}
        length={0.32}
        spacing={0.84}
      >
        <path
          d="M42.2 77.2C43.4 77 44.2 75.8 45.4 74.8C48.4 72.6 52.8 72 56.4 72.8C57.8 73.1 59 73.6 60 74.4L60 75.2C58.6 74.4 57 73.9 55.4 73.7C52 73.2 48.8 74 46.2 76C44.8 77.1 43.4 77.9 42.2 77.6Z"
          fill={deep}
          opacity=".45"
        />
        <path
          d="M47.8 70.6C50.6 69.6 54 69.6 57 70.4C54.4 70.4 51.6 71 49.2 72.4Z"
          fill={light}
          opacity=".45"
        />
      </Painted>
    );
  }

  if (style === "pencil") {
    const outline =
      "M60 71.6C57 70.8 53 71 49.8 72.2C49 72.5 48.6 73.2 49.4 73.5C50.2 73.8 51.2 73.4 52.2 73.1C54.8 72.4 57.6 72.4 60 72.9C62.4 72.4 65.2 72.4 67.8 73.1C68.8 73.4 69.8 73.8 70.6 73.5C71.4 73.2 71 72.5 70.2 72.2C67 71 63 70.8 60 71.6Z";
    return (
      <Painted
        paintKey="pencil"
        outline={outline}
        hair={hair}
        paint={paint}
        width={1.15}
        curves={bothCurves([
          [60, 71.7, 57.2, 70.9, 53.6, 71.2, 50.2, 72.7],
          [60, 72.1, 57.4, 71.4, 54.0, 71.7, 50.8, 73.1],
          [60, 72.5, 57.6, 71.9, 54.4, 72.2, 51.6, 73.4],
          [60, 71.9, 57.4, 71.1, 54.2, 71.4, 51.2, 72.8],
        ])}
        w={0.46}
        length={0.42}
        spacing={0.66}
      >
        <path
          d="M49.4 73.5C50.2 73.8 51.2 73.4 52.2 73.1C54.8 72.4 57.6 72.4 60 72.9L60 73.3C57.6 72.9 55 72.9 52.4 73.6C51.4 73.9 50.2 74.1 49.4 73.8Z"
          fill={deep}
          opacity=".5"
        />
        <path
          d="M51 72.4C53 71.6 55.6 71.4 58 71.8C55.8 72 53.8 72.5 52 73.3Z"
          fill={light}
          opacity=".45"
        />
      </Painted>
    );
  }

  if (style === "walrus") {
    const outline =
      "M60 70.2C56 68.4 50.6 68.8 47 71.2C44.6 72.8 43.6 75.4 44.6 77C45.4 78.2 47.2 78 48.4 76.8C50.4 74.8 53.4 73.4 56.4 73.2C57.8 73.1 59 73.4 60 74C61 73.4 62.2 73.1 63.6 73.2C66.6 73.4 69.6 74.8 71.6 76.8C72.8 78 74.6 78.2 75.4 77C76.4 75.4 75.4 72.8 73 71.2C69.4 68.8 64 68.4 60 70.2Z";
    return (
      <Painted
        paintKey="walrus"
        outline={outline}
        hair={hair}
        paint={paint}
        width={1.3}
        curves={bothCurves([
          [60, 70.6, 56.2, 68.9, 51.4, 69.4, 47.8, 72.0],
          [60, 71.4, 56.6, 69.8, 52.0, 70.3, 48.6, 73.0],
          [60, 72.2, 57.0, 70.7, 52.6, 71.2, 49.6, 74.2],
          [60, 73.0, 57.4, 71.7, 53.4, 72.1, 50.6, 75.2],
          [60, 73.8, 57.8, 72.8, 54.2, 73.2, 51.8, 76.2],
          [48.6, 72.4, 46.6, 74.0, 46.0, 75.8, 46.4, 77.2],
          [50.6, 73.4, 48.6, 74.8, 47.8, 76.2, 48.0, 77.4],
          [60, 71.0, 56.6, 69.4, 51.8, 69.8, 48.2, 72.6],
        ])}
        w={0.66}
        length={0.32}
        spacing={0.84}
      >
        <path
          d="M44.6 77C45.4 78.2 47.2 78 48.4 76.8C50.4 74.8 53.4 73.4 56.4 73.2C57.8 73.1 59 73.4 60 74L60 74.8C58.6 74.2 57 73.9 55.4 74C52.6 74.2 49.8 75.4 47.8 77.4C46.6 78.6 45.4 78.6 44.6 77.4Z"
          fill={deep}
          opacity=".45"
        />
        <path
          d="M47.4 71.4C50.4 69.8 54.4 69.4 57.8 70.4C54.8 70.6 51.8 71.6 49.4 73.4Z"
          fill={light}
          opacity=".45"
        />
      </Painted>
    );
  }

  if (style === "goatee") {
    const chin =
      "M53 81.4C54.8 79.4 57.4 78.8 60 79.6C62.6 78.8 65.2 79.4 67 81.4C68 84.6 67.6 88 65.4 90.2C64.4 91.2 63 91.6 62.2 92.6L61 91.8L60 92.8L59 91.8L57.8 92.6C57 91.6 55.6 91.2 54.6 90.2C52.4 88 52 84.6 53 81.4Z";
    return (
      <g>
        <Moustache hair={hair} paint={paint} />
        <Painted
          paintKey="goatee"
          outline={chin}
          hair={hair}
          paint={paint}
          width={1.3}
          curves={[
            [56.4, 80.8, 56.0, 84.4, 57.0, 88.0, 59.0, 91.4],
            [58.4, 80.2, 58.2, 84.0, 58.8, 87.8, 59.8, 91.8],
            [60.2, 79.8, 60.2, 83.8, 60.2, 88.0, 60.2, 92.2],
            [62.0, 80.2, 62.2, 84.0, 61.6, 87.8, 60.6, 91.8],
            [64.0, 80.8, 64.4, 84.4, 63.4, 88.0, 61.4, 91.4],
            [54.8, 82.6, 54.8, 86.0, 56.0, 88.8, 57.6, 90.8],
            [65.6, 82.6, 65.6, 86.0, 64.4, 88.8, 62.8, 90.8],
          ]}
          w={0.56}
          length={0.4}
          spacing={0.72}
        >
          <path
            d="M60 80.4C62.4 79.8 64.6 80.4 66 82C66.8 84.8 66.4 87.8 64.6 89.8C63.4 91 62 91.4 60 91.8Z"
            fill={deep}
            opacity=".4"
          />
          <path
            d="M54.4 82C55.6 80.6 57.4 80 59.2 80.4C57.6 81 56.2 82 55.4 83.6Z"
            fill={light}
            opacity=".45"
          />
        </Painted>
      </g>
    );
  }

  if (style === "circle") {
    const chin =
      "M48.6 80.4C51.4 78.2 55.6 77.6 60 78.6C64.4 77.6 68.6 78.2 71.4 80.4C73.4 84 72.4 88.4 68.6 90.6C66.4 91.8 63.4 92.2 60 92.2C56.6 92.2 53.6 91.8 51.4 90.6C47.6 88.4 46.6 84 48.6 80.4Z";
    const link =
      "M48.4 72.6C47.6 75.4 48 78 50.2 80.4L53.6 79.2C52 77 51.6 74.8 52.4 72.8Z" +
      "M71.6 72.6C72.4 75.4 72 78 69.8 80.4L66.4 79.2C68 77 68.4 74.8 67.6 72.8Z";
    return (
      <g>
        <Painted
          paintKey="circle-link"
          outline={link}
          hair={hair}
          paint={paint}
          width={1.2}
          curves={bothCurves([
            [49.4, 73.2, 48.8, 75.6, 49.4, 77.8, 51.2, 79.8],
            [51.0, 73.4, 50.6, 75.6, 51.0, 77.4, 52.4, 79.2],
          ])}
          w={0.44}
          length={0.4}
          spacing={0.6}
        />
        <Moustache hair={hair} paint={paint} />
        <Painted
          paintKey="circle-chin"
          outline={chin}
          hair={hair}
          paint={paint}
          width={1.35}
          curves={[
            [52.4, 80.6, 52.2, 84.4, 54.2, 88.2, 57.4, 90.8],
            [54.4, 79.8, 54.2, 84.0, 56.0, 87.8, 58.6, 91.2],
            [56.6, 79.2, 56.4, 83.6, 57.8, 87.6, 59.6, 91.8],
            [58.8, 79.0, 58.8, 83.6, 59.4, 87.8, 60.0, 92.0],
            [61.2, 79.0, 61.2, 83.6, 60.6, 87.8, 60.0, 92.0],
            [63.4, 79.2, 63.6, 83.6, 62.2, 87.6, 60.4, 91.8],
            [65.6, 79.8, 65.8, 84.0, 64.0, 87.8, 61.4, 91.2],
            [67.6, 80.6, 67.8, 84.4, 65.8, 88.2, 62.6, 90.8],
          ]}
          w={0.56}
          length={0.38}
          spacing={0.72}
        >
          <path
            d="M60 79.4C64 78.6 67.6 79.2 70 81.4C71.4 84.6 70.6 88 67.6 90C65.4 91.2 62.8 91.6 60 91.6Z"
            fill={deep}
            opacity=".4"
          />
          <path
            d="M50.4 81.6C52.6 79.8 55.6 79.2 58.4 79.8C55.8 80.6 53.4 81.8 51.8 83.8Z"
            fill={light}
            opacity=".45"
          />
        </Painted>
      </g>
    );
  }

  if (style === "van-dyke") {
    const chin =
      "M53.4 81.2C55 79.2 57.6 78.6 60 79.4C62.4 78.6 65 79.2 66.6 81.2C67.8 85.4 67.2 90.2 64.8 94C63.4 96 61.6 97.4 60 98.2C58.4 97.4 56.6 96 55.2 94C52.8 90.2 52.2 85.4 53.4 81.2Z";
    return (
      <g>
        <Moustache hair={hair} paint={paint} />
        <Painted
          paintKey="van-dyke"
          outline={chin}
          hair={hair}
          paint={paint}
          width={1.35}
          curves={[
            [56.2, 81.0, 56.0, 85.8, 57.6, 91.0, 59.6, 95.6],
            [58.2, 80.2, 58.2, 85.4, 59.2, 91.0, 59.9, 97.0],
            [60.2, 79.8, 60.2, 85.4, 60.2, 91.4, 60.2, 98.0],
            [62.2, 80.2, 62.2, 85.4, 61.2, 91.0, 60.5, 97.0],
            [64.2, 81.0, 64.4, 85.8, 62.8, 91.0, 60.8, 95.6],
            [54.6, 83.0, 54.8, 87.0, 56.6, 91.4, 58.8, 94.4],
            [65.8, 83.0, 65.6, 87.0, 63.8, 91.4, 61.6, 94.4],
          ]}
          w={0.55}
          length={0.38}
          spacing={0.72}
        >
          <path
            d="M60 80.2C62.6 79.6 64.8 80.4 66 82.4C66.8 86.4 66 90.6 63.8 94C62.6 95.8 61.2 97 60 97.6Z"
            fill={deep}
            opacity=".4"
          />
          <path
            d="M54.8 82.2C55.8 80.8 57.4 80 59.2 80.2C57.8 81 56.6 82.2 55.8 84Z"
            fill={light}
            opacity=".45"
          />
        </Painted>
      </g>
    );
  }

  if (style === "soul-patch") {
    const patch =
      "M56.8 81.2C58.2 80 61.8 80 63.2 81.2C64 84 63.2 86.8 61.4 88.2L60.6 89.4L60 88.8L59.4 89.4L58.6 88.2C56.8 86.8 56 84 56.8 81.2Z";
    return (
      <Painted
        paintKey="soul-patch"
        outline={patch}
        hair={hair}
        paint={paint}
        width={1.2}
        curves={[
          [57.6, 82.0, 57.4, 84.0, 58.0, 86.4, 59.2, 88.6],
          [58.6, 81.4, 58.4, 83.6, 58.8, 86.0, 59.6, 88.8],
          [60.0, 81.2, 60.0, 83.8, 60.0, 86.4, 60.0, 89.0],
          [61.4, 81.4, 61.6, 83.6, 61.2, 86.0, 60.4, 88.8],
          [62.4, 82.0, 62.6, 84.0, 62.0, 86.4, 60.8, 88.6],
        ]}
        w={0.42}
        length={0.44}
        spacing={0.56}
      >
        <path
          d="M60 80.6C61.6 80.4 62.6 81 63 82C63.4 84.4 62.8 86.6 61.4 88C60.8 88.6 60.4 88.8 60 88.8Z"
          fill={deep}
          opacity=".4"
        />
        <path
          d="M57.4 82C58 81.2 58.8 80.8 59.6 80.8C58.8 81.4 58.2 82.2 57.8 83.4Z"
          fill={light}
          opacity=".45"
        />
      </Painted>
    );
  }

  if (style === "chin-strap") {
    // A slim band that hugs the jaw from beneath the hair to the chin, plus a
    // low chin patch and moustache.
    const strap =
      "M33.8 55.6C34 63.2 36 70.6 40 77.2C43.2 82.4 48.2 86.8 54.2 90C56 91 58 91.4 60 91.4C62 91.4 64 91 65.8 90C71.8 86.8 76.8 82.4 80 77.2C84 70.6 86 63.2 86.2 55.6C84.4 54.4 82 54.3 80.6 55.4C80.2 62.2 78.4 68.6 74.8 74.2C71.6 79.2 66.8 83.8 62 86.8C61.2 87.3 60.4 87.5 60 87.5C59.6 87.5 58.8 87.3 58 86.8C53.2 83.8 48.4 79.2 45.2 74.2C41.6 68.6 39.8 62.2 39.4 55.4C38 54.3 35.6 54.4 33.8 55.6Z";
    const chin =
      "M54.6 84.2C56.4 82.8 58.2 82.6 60 83.2C61.8 82.6 63.6 82.8 65.4 84.2C66.2 87 64.8 89.2 62.6 90.2L61.4 91.2L60 90.8L58.6 91.2L57.4 90.2C55.2 89.2 53.8 87 54.6 84.2Z";
    return (
      <g>
        <Painted
          paintKey="chin-strap"
          outline={strap}
          hair={hair}
          paint={paint}
          width={1.05}
          curves={bothCurves([
            [34.6, 56.0, 35.0, 63.8, 37.6, 71.2, 41.4, 77.2],
            [41.4, 77.2, 44.6, 82.0, 49.0, 86.2, 54.4, 89.2],
            [36.2, 56.0, 36.6, 63.2, 38.8, 70.0, 42.4, 76.2],
            [42.4, 76.2, 45.6, 80.8, 50.0, 85.0, 55.2, 88.2],
            [37.8, 56.4, 38.2, 62.8, 40.6, 69.2, 44.0, 74.8],
            [44.0, 74.8, 47.0, 78.8, 51.2, 82.4, 56.4, 85.6],
            [39.2, 56.6, 39.6, 62.4, 41.8, 68.4, 45.2, 73.6],
            [45.2, 73.6, 48.0, 77.2, 52.2, 80.6, 57.4, 83.8],
          ])}
          w={0.46}
          length={0.4}
          spacing={0.52}
        >
          <path
            d="M60 87.5C65.2 85.4 70.4 80.8 74.2 75.6C78.6 69.4 81 62 81.4 54.6L84.6 55.4C84.2 63.4 81.6 71.6 76.6 78.6C72.4 84.4 66.4 89.6 60 91.4Z"
            fill={deep}
            opacity=".42"
          />
          <path
            d="M35.8 56.2C36 62.8 38 69.4 41.4 75.2C42 72.4 40 66.6 39.4 61C39.2 58.6 39 56.4 38.8 55.4Z"
            fill={light}
            opacity=".42"
          />
        </Painted>
        <Painted
          paintKey="chin-strap-patch"
          outline={chin}
          hair={hair}
          paint={paint}
          width={1.15}
          curves={[
            [56.2, 84.4, 56.0, 86.2, 57.0, 88.2, 58.6, 89.8],
            [58.3, 83.4, 58.2, 85.8, 58.6, 88.2, 59.4, 90.4],
            [60, 83.2, 60, 85.8, 60, 88.4, 60, 90.8],
            [61.7, 83.4, 61.8, 85.8, 61.4, 88.2, 60.6, 90.4],
            [63.8, 84.4, 64.0, 86.2, 63.0, 88.2, 61.4, 89.8],
          ]}
          w={0.5}
          length={0.42}
          spacing={0.62}
        >
          <path
            d="M60 83.4C62 83.2 63.6 83.8 65 85C64.6 87.4 63 89.2 60 90.4Z"
            fill={deep}
            opacity=".4"
          />
          <path
            d="M55.8 85.4C56.6 84.4 57.8 83.8 59 84C57.8 84.6 56.8 85.6 56.4 87Z"
            fill={light}
            opacity=".45"
          />
        </Painted>
        <Moustache hair={hair} paint={paint} />
      </g>
    );
  }

  if (style === "mutton-chops") {
    // Wide side whiskers from the temple down the cheek to the jaw corner.
    // They stay on the cheek line and leave the upper lip and chin clear.
    const chop =
      "M34.6 47.4C33.4 51.4 33 55.6 33.4 59.8C33.8 64.4 35.4 68.8 37.8 72.8C39.8 76 42 79 44.4 81.4C45 81.9 45.4 81.4 45.2 80.4C46.4 80.4 45.8 78.2 44.6 76.2C43 73.4 42.4 70.4 42.4 67C42.4 62.6 43 58.8 44.2 55.4C44.6 53 44 50.6 42.2 49C40.4 47.4 36.6 46.4 34.6 47.4Z" +
      "M85.4 47.4C86.6 51.4 87 55.6 86.6 59.8C86.2 64.4 84.6 68.8 82.2 72.8C80.2 76 78 79 75.6 81.4C75 81.9 74.6 81.4 74.8 80.4C73.6 80.4 74.2 78.2 75.4 76.2C77 73.4 77.6 70.4 77.6 67C77.6 62.6 77 58.8 75.8 55.4C75.4 53 76 50.6 77.8 49C79.6 47.4 83.4 46.4 85.4 47.4Z";
    return (
      <Painted
        paintKey="mutton-chops"
        outline={chop}
        hair={hair}
        paint={paint}
        width={1.3}
        curves={bothCurves([
          [36.4, 48.4, 35.2, 54.2, 35.4, 61.6, 38.4, 69.0],
          [38.2, 48.2, 37.2, 54.2, 37.6, 61.2, 40.2, 68.4],
          [40.0, 48.6, 39.6, 54.6, 40.0, 61.2, 42.6, 68.2],
          [41.8, 49.8, 41.8, 55.2, 42.2, 61.4, 44.2, 67.8],
          [37.4, 66.4, 38.4, 71.4, 40.6, 76.2, 43.6, 80.6],
          [39.6, 65.6, 40.6, 70.4, 42.4, 75.2, 44.8, 79.4],
        ])}
        w={0.5}
        length={0.36}
        spacing={0.66}
      >
        <Both>
          <path
            d="M42.4 50.2C42.4 56.4 43.2 64.2 45.4 70.8C46 73 46.2 76 46 79.2C44.2 77 42.4 74 41.2 70.2C39.8 64 39.8 56.6 40.8 50.8Z"
            fill={deep}
            opacity=".42"
          />
          <path
            d="M35.4 48.8C34 53.4 34 59.2 35.6 65C35.8 59.6 36.2 54.2 37.6 50.2Z"
            fill={light}
            opacity=".45"
          />
        </Both>
      </Painted>
    );
  }

  if (style === "long-beard") {
    // Long flowing beard. The mouth stays clear so the face still reads.
    const beard =
      "M35.0 52.8C33.0 62.0 34.0 73.4 38.4 83.6C41.6 91.4 46.2 98.4 51.6 104.4L53.2 107.6L55.4 105.6L57.4 108.6L59.4 106.4L60 108.8L60.6 106.4L62.6 108.6L64.6 105.6L66.8 107.6L68.4 104.4C73.8 98.4 78.4 91.4 81.6 83.6C86.0 73.4 87.0 62.0 85.0 52.8C81.6 60.4 77.6 66.2 72.6 70.6C69.6 72.2 65 72.8 60 72.8C55 72.8 50.4 72.2 47.4 70.6C42.4 66.2 38.4 60.4 35.0 52.8Z" +
      CHIN_MOUTH_HOLE;
    return (
      <g>
        <Painted
          paintKey="long-beard"
          outline={beard}
          hair={hair}
          paint={paint}
          width={1.45}
          curves={bothCurves([
            [38.2, 55.0, 36.4, 65.0, 39.4, 77.4, 47.4, 88.6],
            [40.8, 57.6, 39.8, 66.4, 42.6, 77.6, 50.4, 88.4],
            [43.4, 61.4, 43.6, 69.4, 46.4, 79.4, 53.4, 89.6],
            [46.4, 66.6, 47.0, 73.6, 49.6, 82.4, 55.6, 92.6],
            [49.4, 71.2, 50.2, 77.6, 52.6, 85.6, 57.4, 95.4],
            [52.4, 73.4, 53.0, 79.4, 55.0, 87.4, 59.0, 97.6],
            [55.4, 74.0, 55.8, 80.0, 57.2, 88.0, 60.0, 98.4],
            [58.0, 74.2, 58.2, 80.4, 58.8, 88.4, 60.4, 99.4],
            [60.2, 74.4, 60.2, 81.0, 60.2, 90.0, 60.2, 101.0],
            [39.6, 62.4, 39.2, 71.0, 42.0, 80.6, 48.0, 90.4],
            [42.0, 67.0, 42.4, 74.6, 45.4, 83.6, 51.8, 93.2],
            [48.0, 72.0, 48.0, 78.6, 50.8, 86.4, 55.4, 96.2],
            [54.0, 74.2, 54.2, 80.6, 56.0, 88.6, 59.4, 98.8],
            [57.0, 74.2, 57.2, 80.8, 58.2, 89.2, 60.2, 100.0],
            [53.0, 94.0, 53.6, 98.6, 55.0, 103.2, 57.2, 107.8],
            [56.4, 96.0, 56.8, 100.0, 58.0, 104.4, 59.6, 109.4],
            [48.6, 88.4, 50.0, 93.6, 52.6, 98.8, 55.6, 103.4],
            [36.4, 54.4, 35.0, 64.4, 38.0, 76.4, 45.6, 88.0],
            [41.8, 59.6, 42.2, 67.6, 45.0, 77.4, 52.0, 88.0],
            [37.0, 68.8, 38.8, 76.4, 42.8, 83.4, 48.4, 90.0],
          ])}
          w={0.68}
          length={0.32}
          spacing={0.86}
        >
          <path
            d="M60 73.6C64.4 73.6 68.4 74.2 72 71.6C76.4 69.4 80.6 63.4 83.4 55C85.4 66.4 84.6 78 80.4 88C76.6 97.4 70.4 104 63.6 106.6C62.6 107 61.4 107.2 60 107.4Z"
            fill={deep}
            opacity=".38"
          />
          <path
            d="M37.4 55.6C36.6 64.6 37.6 75.4 40.8 85.6C42.4 81.4 40.6 70.4 40.6 62C40.6 59.4 40.4 57 40 55Z"
            fill={light}
            opacity=".42"
          />
        </Painted>
        <Moustache hair={hair} paint={paint} />
      </g>
    );
  }

  // Full beard. Cheek line follows the moustache, the jaw hangs slightly below
  // the chin, and a mouth opening keeps the lips visible.
  const beard =
    "M35.0 53.2C33.2 60.4 34.2 70.4 38.6 78.4C42.0 84.6 47.8 89.4 53.0 91.0L54.4 93.2L56.4 91.4L58.2 93.6L59.8 91.6L60 93.6L60.2 91.6L61.8 93.6L63.6 91.4L65.6 93.2L67.0 91.0C72.2 89.4 78.0 84.6 81.4 78.4C85.8 70.4 86.8 60.4 85.0 53.2C81.6 60.6 77.6 66.4 72.6 70.8C69.6 72.4 65 73.0 60 73.0C55 73.0 50.4 72.4 47.4 70.8C42.4 66.4 38.4 60.6 35.0 53.2Z" +
    CHIN_MOUTH_HOLE;
  return (
    <g>
      <Painted
        paintKey="full-beard"
        outline={beard}
        hair={hair}
        paint={paint}
        width={1.45}
        curves={bothCurves([
          [38.2, 55.0, 37.0, 63.6, 40.2, 73.6, 46.6, 82.8],
          [40.6, 57.6, 40.4, 65.2, 43.4, 74.0, 49.4, 82.0],
          [43.4, 61.6, 44.0, 68.0, 46.8, 75.0, 51.8, 81.6],
          [46.4, 66.8, 47.4, 72.0, 49.4, 77.6, 53.4, 82.2],
          [49.4, 71.4, 50.4, 76.0, 52.2, 80.6, 55.4, 85.8],
          [52.4, 73.6, 53.4, 77.8, 55.0, 82.0, 57.4, 86.4],
          [55.4, 74.0, 56.0, 78.2, 57.0, 82.6, 58.8, 87.4],
          [58.0, 74.2, 58.2, 78.6, 58.8, 83.2, 59.8, 88.2],
          [60.2, 74.4, 60.2, 79.0, 60.2, 84.0, 60.2, 89.6],
          [44.0, 60.0, 45.0, 66.4, 48.2, 73.4, 53.6, 79.4],
          [41.8, 66.4, 42.8, 72.4, 45.2, 78.6, 49.0, 83.6],
          [39.6, 62.0, 39.4, 68.8, 41.6, 75.6, 45.6, 81.8],
          [48.0, 72.0, 48.2, 77.4, 50.6, 82.8, 54.6, 88.0],
          [54.0, 74.2, 54.4, 79.0, 55.8, 83.8, 58.0, 88.8],
          [57.0, 74.2, 57.2, 79.2, 58.0, 84.0, 59.2, 89.6],
          [53.4, 84.6, 54.2, 88.4, 55.4, 90.8, 56.6, 92.6],
          [56.6, 85.6, 57.2, 89.0, 58.2, 91.4, 59.2, 93.0],
          [36.4, 56.0, 35.4, 64.0, 38.0, 72.6, 43.8, 80.4],
          [43.0, 58.6, 43.6, 66.0, 46.2, 73.6, 51.4, 80.4],
          [37.8, 68.0, 39.2, 73.4, 42.0, 78.8, 46.2, 83.8],
        ])}
        w={0.66}
        length={0.32}
        spacing={0.84}
      >
        <path
          d="M60 73.6C64.4 73.6 68.4 74.2 72 71.6C76.4 69.4 80.6 63.4 83.4 55C84.6 64.4 83.6 73.4 79.6 81C76.6 86.4 72 89.6 66.6 91.6C64.4 92.4 62.2 92.4 60 92.4Z"
          fill={deep}
          opacity=".38"
        />
        <path
          d="M37.4 55.6C36.6 63.4 37.6 72 40.8 79.6C42.4 76.4 40.6 68 40.6 61.4C40.6 59 40.4 57 40 55Z"
          fill={light}
          opacity=".42"
        />
      </Painted>
      <Moustache hair={hair} paint={paint} />
    </g>
  );
}
