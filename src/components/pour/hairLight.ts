import type { HairStyleId } from "@/lib/bartender";
import { hairGuides, type Brush, type LockGuide } from "./strandArt";

type Paint = {
  shade: string;
  edge: string;
  sheen: string;
  flecks: string;
  glints: string;
  threads: string;
};
const paintings = new Map<HairStyleId, Paint>();

// Stroke width, length of a reflection along the curve and spacing of adjacent hairs.
// Tight coils and braids have short bright facets. Straight hair reflects in long ribbons.
const brushes: Record<Brush, [number, number, number]> = {
  waves: [1, 0.24, 1],
  curls: [0.84, 0.17, 0.8],
  straight: [0.86, 0.32, 0.86],
  bun: [0.85, 0.22, 0.86],
  braid: [0.92, 0.17, 0.84],
  layers: [1, 0.25, 1],
  short: [0.75, 0.16, 0.74],
  updo: [0.91, 0.26, 0.85],
  sweep: [1, 0.28, 1],
  spikes: [0.88, 0.18, 0.81],
};

// A point on a cubic and a unit vector across the strand at that point.
function sample([x0, y0, x1, y1, x2, y2, x3, y3]: LockGuide, t: number) {
  const a = 1 - t,
    b = a * a,
    c = t * t;
  const x = b * a * x0 + 3 * b * t * x1 + 3 * c * a * x2 + c * t * x3;
  const y = b * a * y0 + 3 * b * t * y1 + 3 * c * a * y2 + c * t * y3;
  const dx = b * (x1 - x0) + 2 * a * t * (x2 - x1) + c * (x3 - x2);
  const dy = b * (y1 - y0) + 2 * a * t * (y2 - y1) + c * (y3 - y2);
  const length = Math.hypot(dx, dy) || 1;
  return { x, y, nx: -dy / length, ny: dx / length };
}

const round = (n: number) => Math.round(n * 10) / 10;

// Quadratic segments taper to a point at either end. Offsetting across the
// curve (instead of along a fixed axis) keeps parallel highlights on the lock.
export function stroke(curve: LockGuide, center: number, length: number, offset: number, width: number) {
  const lo = Math.max(0, center - length / 2),
    hi = Math.min(1, center + length / 2);
  const n = length > 0.6 ? 4 : length > 0.27 ? 2 : 1;
  const left = [],
    right = [];
  for (let j = 0; j <= 2 * n; j++) {
    const f = j / (2 * n);
    const { x, y, nx, ny } = sample(curve, lo + f * (hi - lo));
    const r = width * 0.5 * Math.sin(f * Math.PI);
    left.push({ x: x + nx * (offset + r), y: y + ny * (offset + r) });
    right.push({ x: x + nx * (offset - r), y: y + ny * (offset - r) });
  }
  let d = "M" + round(left[0]!.x) + " " + round(left[0]!.y);
  for (const side of [left, right.reverse()]) {
    for (let j = 0; j < 2 * n; j += 2) {
      const a = side[j]!,
        m = side[j + 1]!,
        b = side[j + 2]!;
      d +=
        "Q" +
        round(2 * m.x - (a.x + b.x) / 2) +
        " " +
        round(2 * m.y - (a.y + b.y) / 2) +
        " " +
        round(b.x) +
        " " +
        round(b.y);
    }
  }
  return d + "Z";
}

// Short, broken patches cross several parallel hairs at the high point of a lock.
export function reflection(curve: LockGuide, t: number, side: number, w: number) {
  const { x, y, nx, ny } = sample(curve, t);
  const points = [
    [0.45, 0],
    [1.8, -1.68],
    [1.8, -0.43],
    [2.86, -1.2],
    [3.6, 0.1],
    [4.12, -0.36],
    [5.55, 0.31],
    [4.36, 0.56],
    [4.64, 1.12],
    [2.51, 0.54],
    [2.36, 1.8],
    [1.02, 0.9],
  ] as const;
  return (
    "M" +
    points
      .map(([u, v]) => {
        const a = u * side,
          b = v * w * 1.37;
        return round(x + nx * a + ny * b) + " " + round(y + ny * a - nx * b);
      })
      .join("L") +
    "Z"
  );
}

// Build each cut only once. All preview sizes, skin tones and dyes share the
// same path data, and outlines stay sharp as the portrait is enlarged.
export function hairLight(id: HairStyleId): Paint {
  const saved = paintings.get(id);
  if (saved) return saved;
  const { brush, curves } = hairGuides[id];
  const [width, length, spacing] = brushes[brush];
  const paint: Paint = { shade: "", edge: "", sheen: "", flecks: "", glints: "", threads: "" };
  curves.forEach((curve, i) => {
    const small = Math.hypot(curve[6] - curve[0], curve[7] - curve[1]) < 17;
    const w = width * (small ? 0.69 : 1);
    const clipped =
      id === "crew-cut" ||
      (curve[0] >= 28 &&
        curve[1] >= -4 &&
        ["fade", "taper-fade", "undercut", "textured-crop"].includes(id));
    const side = (i % 3 === 1 ? -1 : 1) * spacing * (small ? 0.67 : 1);
    const full = i % 3 === 0 || (i % 2 === 0 && (brush === "curls" || brush === "braid"));
    const center = 0.34 + ((i * 11 + 1) % 19) * 0.016;
    if (!clipped && (full || (brush === "short" ? i % 4 === 1 : i % 5 === 1))) {
      paint.flecks += reflection(curve, center, side, w);
    }
    // A dark root, a tapered inner edge and a lighter stroke that follows it.
    paint.shade += stroke(curve, 0.47, 0.92, -1.9 * side, w * (full ? 6.2 : 4.5));
    paint.edge += stroke(curve, 0.52, 0.93, 0.13 * side, w * (full ? 1.49 : 1.07));
    if (clipped) {
      paint.glints += stroke(curve, 0.48, 0.4, 0.97, w * 0.5);
      return;
    }
    paint.threads += stroke(curve, center + 0.117, 0.44, 1.04 * side, w * 0.47);
    if (!small) paint.edge += stroke(curve, 0.59, 0.62, -3.1 * side, w * 0.47);
    if (i % 4 === 2 && !small) return;
    const span = length * (i % 2 === 0 ? 1.15 : 0.86);
    paint.sheen += stroke(curve, center, span * 1.85, 2.35 * side, w * 4.76);
    paint.glints += stroke(
      curve,
      center - 0.014,
      span * 0.78,
      1.95 * side,
      w * (full ? 0.96 : 0.58),
    );
    if (full) {
      paint.threads += stroke(curve, center + 0.024, span * 0.41, 3.05 * side, 0.87 * w);
      paint.glints += stroke(curve, center + 0.06, span * 0.66, 4.04 * side, 0.88 * w);
      paint.shade += stroke(curve, 0.78, 0.41, 2.78 * side, w * 1.23);
    }
  });
  // Distinct short fibers give close fades a softer finish at the temples.
  const tight = id === "crew-cut";
  if (tight || ["fade", "taper-fade", "undercut", "textured-crop"].includes(id)) {
    for (const sign of tight ? [-1, 1] : [1]) {
      for (let i = 0; i < 48; i++) {
        const x = sign * (30.75 + ((i * 3.71) % 7.4));
        const y = 3 + ((i * 5.91) % 15);
        const mark = "M" + round(x) + " " + round(y) + "l" + 0.4 * sign + " 1.45l-.77 -.68Z";
        if (i % 5 === 0) paint.glints += mark;
        else paint.shade += mark;
      }
    }
  }
  if (tight) {
    for (let i = 0; i < 95; i++) {
      const x = ((i * 7.34) % 52) - 26;
      const y = round(-3.5 - ((i * 4.73) % 26) + 0.014 * x * x);
      if (y > -3) continue;
      const mark =
        "M" + round(x) + " " + y + "q" + round(-x * 0.043) + " .5 .69 2.13q.21 -1 -.69 -2.13Z";
      if (i % 7 === 0) paint.glints += mark;
      else paint.shade += mark;
    }
  }
  paintings.set(id, paint);
  return paint;
}
