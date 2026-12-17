// Shared palette and small shape helpers for the flat cartoon hair.
// Hair uses flat colour blocks with a dark brown outline, a warm highlight
// ribbon and one darker shade for inner strand lines.

import type { HairStyleId } from "@/lib/bartender";

export const HAIR_INK = "#2b1710";

export type HairColors = {
  base: string;
  light: string;
  glow: string;
  shade: string;
  deep: string;
};

export function mixHex(from: string, to: string, amount: number): string {
  const parse = (hex: string) => {
    const value = hex.replace("#", "");
    if (value.length !== 6) return null;
    const num = Number.parseInt(value, 16);
    if (Number.isNaN(num)) return null;
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255] as const;
  };
  const a = parse(from);
  const b = parse(to);
  if (!a || !b) return from;
  const mix = (index: 0 | 1 | 2) =>
    Math.round(a[index] + (b[index] - a[index]) * amount)
      .toString(16)
      .padStart(2, "0");
  return `#${mix(0)}${mix(1)}${mix(2)}`;
}

export function hairPalette(hex: string): HairColors {
  return {
    base: hex,
    light: mixHex(hex, "#f2b67c", 0.4),
    glow: mixHex(hex, "#ffe0b2", 0.58),
    shade: mixHex(hex, "#1c0d07", 0.36),
    deep: mixHex(hex, "#120805", 0.56),
  };
}

/** Points along a curl spiral. Used for curls, buns and textured hair. */
export function spiralPath(
  cx: number,
  cy: number,
  r: number,
  flip = false,
  turns = 1.1,
  start = -1.1,
): string {
  const steps = 18;
  const points: string[] = [];
  for (let index = 0; index <= steps; index += 1) {
    const t = index / steps;
    const angle = start + (flip ? -1 : 1) * t * turns * Math.PI * 2;
    const radius = r * (0.18 + 0.82 * t);
    points.push(`${(cx + Math.cos(angle) * radius).toFixed(2)} ${(cy + Math.sin(angle) * radius).toFixed(2)}`);
  }
  return `M${points.join(" L")}`;
}

export function Coil({
  cx,
  cy,
  r,
  color,
  width = 1.6,
  flip = false,
  opacity = 0.65,
  turns = 1.1,
  start = -1.1,
}: {
  cx: number;
  cy: number;
  r: number;
  color: string;
  width?: number;
  flip?: boolean;
  opacity?: number;
  turns?: number;
  start?: number;
}) {
  return (
    <path
      d={spiralPath(cx, cy, r, flip, turns, start)}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
}

/** A glossy ribbon highlight: a warm light stroke with a bright centre line. */
export function Shine({
  d,
  hair,
  width = 2.4,
  opacity = 0.95,
}: {
  d: string;
  hair: HairColors;
  width?: number;
  opacity?: number;
}) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={hair.light} strokeWidth={width} opacity={opacity} />
      <path
        d={d}
        stroke={hair.glow}
        strokeWidth={Math.max(0.75, width * 0.36).toFixed(2)}
        opacity={opacity}
      />
    </g>
  );
}

/** One chunky round curl with a flat fill, highlight arc and inner coil. */
export function CurlPuff({
  cx,
  cy,
  r,
  hair,
  flip = false,
  rot = 0,
  strokeWidth = 2.6,
  swirl = 0.5,
}: {
  cx: number;
  cy: number;
  r: number;
  hair: HairColors;
  flip?: boolean;
  rot?: number;
  strokeWidth?: number;
  swirl?: number;
}) {
  const shine = `M${(cx - r * 0.58).toFixed(2)} ${(cy - r * 0.14).toFixed(2)} C${(cx - r * 0.5).toFixed(2)} ${(cy - r * 0.6).toFixed(2)} ${(cx - r * 0.02).toFixed(2)} ${(cy - r * 0.78).toFixed(2)} ${(cx + r * 0.34).toFixed(2)} ${(cy - r * 0.56).toFixed(2)}`;
  return (
    <g transform={rot ? `rotate(${rot} ${cx} ${cy})` : undefined}>
      <circle cx={cx} cy={cy} r={r} fill={hair.base} stroke={HAIR_INK} strokeWidth={strokeWidth} />
      <path
        d={shine}
        fill="none"
        stroke={hair.light}
        strokeWidth={Math.max(1.8, r * 0.26).toFixed(2)}
        strokeLinecap="round"
        opacity="0.9"
      />
      <path
        d={shine}
        fill="none"
        stroke={hair.glow}
        strokeWidth={Math.max(0.8, r * 0.1).toFixed(2)}
        strokeLinecap="round"
        opacity="0.9"
      />
      <Coil
        cx={cx + r * 0.04}
        cy={cy + r * 0.06}
        r={r * swirl}
        color={hair.shade}
        width={1.5}
        flip={flip}
        opacity={0.45}
      />
    </g>
  );
}

export type HairPartProps = { style: HairStyleId; hair: HairColors };
