import type { HairStyleId } from "@/lib/bartender";
import { hairGuides, type Brush, type LockGuide } from "./strandArt";

type Paint = {
  body: string;
  rim: string;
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

const round = (n: number) => Math.round(n * 100) / 100;

// Quadratic segments taper to a point at either end. Offsetting across the
// curve (instead of along a fixed axis) keeps parallel highlights on the lock.
export function stroke(
  curve: LockGuide,
  center: number,
  length: number,
  offset: number,
  width: number,
) {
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

// The long, continuous strokes define the major locks. These coordinates
// are in each cut's part-relative frame, independent of the avatar size.
// Shorter guide curves in strandArt add the finer pencil work underneath.
const accents: Record<HairStyleId, LockGuide[]> = {
  "classic-sweep": [
    [-22, -12, -25, -50, 16, -49, 38, -15],
    [-19, -12, -3, -51, 25, 15, 48, 2],
    [-15, -2, -17, -28, 14, -9, 19, 6],
    [-23, -19, -36, -22, -31, 13, -50, 9],
    [13, -5, 21, 4, 23, 22, 46, 12],
  ],
  "messy-waves": [
    [10, -21, 2, -49, -22, -37, -37, -19],
    [8, -19, -12, -36, -20, 3, -48, -3],
    [-8, -14, -31, -7, -25, 17, -43, 12],
    [13, -25, 33, -42, 35, 0, 49, -10],
    [18, -19, 9, -1, 36, 2, 26, 21],
    [4, -22, -14, -11, 5, -4, 3, 13],
  ],
  "curly-top": [
    [-36, -14, -40, -27, -9, -37, -15, -9],
    [-22, -25, -22, -38, 7, -44, 8, -24],
    [-16, -11, -9, -36, 13, -16, 2, -4],
    [3, -29, 21, -53, 31, -24, 21, -20],
    [19, -9, 23, -32, 41, -19, 39, -9],
    [-40, 7, -47, -4, -23, -17, -27, 1],
    [13, 6, 9, -11, 32, -6, 29, 12],
  ],
  "textured-crop": [
    [26, -9, 19, -36, -14, -40, -34, -19],
    [18, -13, -2, -36, -27, 0, -46, -11],
    [19, -8, -16, -17, -19, 13, -40, 6],
    [-20, 13, -10, -3, 13, 3, 21, -14],
    [26, -17, 35, -27, 39, -10, 43, -10],
  ],
  quiff: [
    [-33, -10, -37, -35, -7, -43, 16, -40],
    [-22, -10, -21, -42, 27, -42, 25, -19],
    [-13, -6, -19, -26, 31, -38, 24, -4],
    [-4, -4, 2, -22, 33, -16, 19, 12],
    [-37, -23, -46, -8, -26, 3, -20, -3],
    [28, -12, 39, -24, 39, -6, 46, -8],
  ],
  "side-part": [
    [18, -10, 8, -44, -24, -37, -39, -8],
    [16, -6, -15, -36, -23, 17, -48, 8],
    [9, -4, -14, -17, -11, 18, -41, 19],
    [18, -18, 38, -25, 30, 14, 46, 10],
  ],
  "crew-cut": [
    [-35, -9, -34, -22, -17, -31, -6, -28],
    [-20, -26, -8, -36, 11, -32, 16, -30],
    [9, -28, 26, -31, 34, -14, 34, -6],
    [-26, -5, -15, -9, -12, -2, -4, -1],
    [6, -2, 20, -6, 17, -10, 22, -13],
  ],
  fade: [
    [22, -13, 25, -39, -9, -47, -28, -25],
    [20, -10, 12, -38, -21, -26, -36, -8],
    [18, -5, 10, -27, -21, 6, -43, 0],
    [11, -6, -13, -11, -16, 17, -37, 9],
    [26, -16, 41, -18, 38, -3, 43, 1],
  ],
  pompadour: [
    [-20, -7, -33, -47, 22, -52, 36, -18],
    [-18, -8, -15, -39, 19, -29, 31, -11],
    [-13, -5, -10, -31, 19, 12, 46, -1],
    [-25, -20, -37, -15, -28, 7, -45, 7],
    [9, -6, 21, 0, 16, 15, 42, 11],
  ],
  "spiky-hair": [
    [-13, 0, -25, -25, -7, -34, 6, -47],
    [-9, -7, -12, -33, 25, -24, 32, -38],
    [-6, -14, 13, -30, 28, 0, 46, -13],
    [-4, -7, 18, -18, 28, 16, 47, 2],
    [-20, -23, -39, -24, -29, 2, -49, -6],
    [-7, -15, -9, 1, 4, 6, 4, 14],
  ],
  "curtain-fringe": [
    [10, -12, 0, -45, -26, -37, -40, -12],
    [9, -9, -14, -33, -21, 21, -47, 7],
    [8, -6, -19, -23, -12, 18, -36, 22],
    [10, -11, 24, -44, 36, 12, 51, 6],
    [12, -3, 32, -21, 22, 13, 42, 19],
  ],
  "man-bun": [
    [-18, -32, -30, -52, -3, -55, 10, -49],
    [14, -31, 24, -44, 14, -49, 4, -51],
    [-6, -32, -20, -22, -14, -6, -4, 0],
    [3, -31, 15, -20, 10, -3, 5, -1],
    [-17, -27, -39, -19, -19, -7, -28, 11],
    [19, -27, 36, -19, 22, -9, 31, 9],
  ],
  "long-flow": [
    [-1, -12, -21, -45, -37, 4, -56, 18],
    [-1, -4, -20, -23, -28, 29, -56, 24],
    [2, -16, 22, -47, 36, 14, 57, 16],
    [1, -4, 27, -18, 17, 12, 53, 24],
    [-44, 24, -72, 55, -25, 51, -54, 80],
    [40, 23, 69, 56, 28, 55, 54, 78],
    [-30, 43, -20, 68, -50, 63, -29, 90],
    [29, 46, 26, 66, 51, 70, 33, 91],
  ],
  undercut: [
    [20, -10, 19, -39, -19, -44, -34, -14],
    [19, -8, -9, -45, -21, 4, -47, 0],
    [13, -6, -12, -21, -20, 14, -42, 10],
    [20, -21, 33, -34, 39, -9, 44, -14],
  ],
  "taper-fade": [
    [23, -9, 30, -35, -10, -46, -33, -21],
    [21, -11, -4, -39, -23, 1, -47, -8],
    [17, -10, -8, -15, -28, 17, -42, 1],
    [12, -10, -13, 2, -11, 14, -27, 9],
    [26, -18, 34, -28, 40, -13, 42, -12],
  ],
  "wavy-fringe": [
    [10, -15, 8, -44, -26, -34, -38, -16],
    [9, -12, -9, -35, -28, 10, -47, -4],
    [1, -11, -21, -5, -24, 21, -44, 10],
    [12, -16, 35, -39, 30, 5, 49, 2],
    [10, -11, 33, -16, 23, 13, 44, 14],
    [6, -14, -14, -5, -1, 11, 3, 12],
  ],

  "long-waves": [
    [-1, -16, -14, -46, -33, -19, -42, -6],
    [0, -8, -22, -34, -31, 8, -56, 22],
    [0, -1, -22, -14, -25, 28, -51, 29],
    [1, -16, 14, -46, 33, -19, 42, -6],
    [0, -8, 22, -34, 31, 8, 56, 22],
    [0, -1, 22, -14, 25, 28, 51, 29],
    [-41, 27, -73, 51, -15, 55, -53, 89],
    [-54, 20, -85, 47, -45, 51, -67, 71],
    [-52, 82, -78, 99, -50, 118, -64, 123],
    [-27, 47, -5, 82, -55, 79, -35, 120],
    [45, 18, 77, 40, 26, 59, 56, 83],
    [37, 27, 60, 47, 11, 59, 51, 95],
    [48, 74, 83, 104, 37, 113, 59, 125],
  ],
  "curly-cascade": [
    [-3, -14, -6, -39, -28, -29, -29, -11],
    [2, -14, 15, -39, 31, -21, 28, -7],
    [-32, -14, -57, 0, -25, 5, -49, 23],
    [29, -12, 52, -4, 29, 20, 51, 22],
    [-45, 22, -68, 43, -36, 41, -53, 59],
    [44, 26, 71, 36, 38, 55, 59, 66],
    [-55, 55, -76, 80, -45, 75, -63, 94],
    [57, 58, 42, 73, 70, 81, 55, 96],
    [-36, 34, -53, 55, -16, 63, -37, 78],
    [35, 35, 56, 57, 19, 61, 39, 78],
    [-42, 76, -72, 92, -29, 106, -43, 122],
    [39, 71, 66, 94, 30, 106, 40, 125],
  ],
  "sleek-straight": [
    [-1, -11, -27, -43, -45, 3, -42, 63],
    [-1, -3, -30, -25, -34, 25, -32, 71],
    [1, -12, 30, -41, 44, 4, 41, 55],
    [1, -3, 31, -24, 36, 26, 34, 73],
    [-33, -18, -49, 8, -39, 91, -59, 131],
    [-38, 18, -44, 57, -40, 103, -34, 127],
    [35, -15, 48, 9, 42, 88, 60, 131],
    [38, 12, 48, 57, 39, 93, 37, 127],
  ],
  "messy-bun": [
    [-21, -34, -29, -55, 8, -65, 21, -42],
    [-6, -35, -20, -46, 3, -62, 9, -54],
    [5, -34, 13, -38, 21, -48, 5, -56],
    [-12, -35, -44, -30, -35, -1, -48, 4],
    [11, -34, 46, -27, 35, -2, 49, 6],
    [-1, -8, -14, -38, -38, 27, -49, 11],
    [0, -5, 28, -30, 28, 11, 39, 22],
  ],
  "high-ponytail": [
    [-3, -33, 5, -58, 43, -60, 51, -25],
    [5, -32, 49, -55, 58, -2, 59, 29],
    [42, -19, 84, 9, 31, 50, 74, 63],
    [49, 16, 63, 44, 39, 63, 68, 83],
    [38, 31, 30, 65, 66, 59, 51, 89],
    [-2, -10, -17, -35, -34, -8, -38, 16],
    [2, -7, 24, -42, 38, 3, 36, 34],
    [-2, -2, -26, -19, -30, 18, -33, 43],
    [1, -3, 19, -20, 29, 13, 32, 28],
  ],
  "half-up-bun": [
    [-21, -28, -33, -52, -2, -63, 15, -46],
    [4, -29, 12, -34, 25, -55, 2, -50],
    [-1, -8, -30, -38, -29, 16, -55, 20],
    [2, -7, 30, -37, 26, 12, 54, 19],
    [-35, 13, -67, 39, -19, 50, -55, 74],
    [36, 16, 66, 39, 25, 46, 53, 79],
    [-52, 30, -84, 62, -37, 65, -66, 96],
    [48, 33, 86, 59, 39, 70, 67, 94],
    [-34, 55, -16, 80, -58, 84, -39, 119],
    [34, 57, 24, 84, 68, 91, 43, 118],
  ],
  "braided-crown": [
    [-2, -7, -17, -24, -28, 15, -44, 14],
    [2, -7, 18, -24, 23, 9, 43, 16],
    [-45, 14, -51, -15, -20, -34, -1, -34],
    [45, 14, 51, -15, 19, -34, 0, -34],
    [-5, -19, -17, -13, -22, 0, -33, -2],
    [3, -18, 22, -17, 24, 1, 33, 1],
  ],
  "beach-waves": [
    [-1, -12, -23, -47, -41, 7, -58, 14],
    [-1, -6, -23, -29, -30, 30, -62, 25],
    [2, -10, 24, -47, 38, 13, 58, 16],
    [1, -5, 23, -28, 26, 24, 64, 31],
    [-52, 21, -82, 60, -19, 59, -61, 91],
    [49, 22, 86, 55, 29, 59, 59, 87],
    [-32, 26, -58, 59, -7, 57, -43, 92],
    [34, 22, 55, 43, 14, 64, 42, 87],
    [-42, 73, -88, 99, -36, 112, -66, 128],
    [50, 75, 83, 100, 43, 114, 59, 131],
  ],
  "side-braid": [
    [24, -14, 18, -52, -26, -42, -42, -13],
    [23, -9, 0, -38, -19, -4, -50, 9],
    [16, -5, -4, -24, -19, 24, -51, 21],
    [24, -17, 46, -25, 49, 15, 41, 30],
    [-44, 12, -58, 42, -48, 50, -24, 61],
    [-34, 13, -44, 33, -36, 43, -22, 54],
    [33, 1, 55, 29, 29, 37, 38, 54],
  ],
  "double-buns": [
    [-21, -29, -33, -41, -61, -33, -56, -12],
    [21, -29, 33, -41, 61, -33, 56, -12],
    [-22, -24, -46, -7, -63, -29, -38, -31],
    [22, -25, 40, -6, 62, -30, 39, -29],
    [-2, -13, -22, -45, -41, -13, -42, 7],
    [2, -13, 25, -45, 41, -10, 43, 9],
    [-1, -4, -26, -27, -30, 21, -44, 23],
    [1, -4, 25, -28, 28, 20, 44, 24],
  ],
  "curtain-bangs": [
    [-2, -10, -29, -42, -33, 18, -61, 21],
    [1, -9, 29, -43, 32, 15, 61, 21],
    [-2, -4, -24, -26, -29, 31, -52, 27],
    [2, -4, 25, -26, 27, 31, 54, 28],
    [-44, 19, -81, 50, -22, 54, -54, 87],
    [45, 16, 81, 49, 26, 54, 50, 86],
    [-36, 34, -23, 70, -63, 87, -37, 113],
    [35, 31, 20, 68, 60, 84, 38, 115],
  ],
  "layered-cut": [
    [-1, -11, -18, -44, -48, 16, -62, 9],
    [1, -10, 22, -47, 43, 18, 60, 11],
    [-1, -4, -22, -26, -25, 29, -62, 22],
    [1, -4, 23, -25, 19, 27, 59, 25],
    [-46, 16, -74, 51, -23, 46, -66, 75],
    [47, 18, 78, 43, 29, 47, 64, 74],
    [-31, 29, -5, 56, -75, 78, -34, 100],
    [32, 26, 8, 54, 68, 73, 32, 99],
  ],
  "short-bob": [
    [8, -13, -18, -50, -48, 1, -53, 31],
    [8, -7, -18, -33, -51, 22, -39, 60],
    [7, -3, -25, -18, -45, 36, -24, 77],
    [10, -13, 39, -46, 63, 29, 51, 57],
    [10, -6, 42, -26, 58, 54, 32, 77],
    [10, -2, 33, -18, 41, 44, 28, 70],
    [-47, -5, -62, 32, -58, 70, -33, 74],
  ],
  "pixie-cut": [
    [24, -10, 21, -38, -23, -40, -40, -18],
    [19, -9, -2, -37, -33, 6, -52, -11],
    [15, -8, -17, -18, -21, 11, -46, 5],
    [8, -13, 4, -4, -20, 11, -16, 22],
    [22, -16, 36, -32, 51, 7, 53, -6],
    [21, -8, 29, -18, 32, 18, 48, 11],
  ],
  "elegant-updo": [
    [-52, -7, -39, -44, 13, -48, 33, -20],
    [-57, -2, -36, -23, 5, -27, 31, -16],
    [-54, 0, -31, 18, -6, -36, 37, -11],
    [-41, 17, -5, 20, -4, -22, 36, -6],
    [-46, 20, -73, 31, -45, 78, -19, 64],
    [-50, 22, -69, 37, -38, 66, -27, 57],
    [32, -12, 52, -8, 41, 25, 50, 48],
  ],
  "high-bun": [
    [-20, -34, -30, -58, 1, -62, 17, -47],
    [-4, -37, -18, -51, 3, -65, 12, -49],
    [8, -38, 25, -44, 15, -52, 7, -57],
    [-12, -33, -34, -30, -37, 0, -47, 10],
    [11, -34, 38, -24, 33, 3, 45, 8],
    [-2, -7, -17, -44, -32, 11, -43, 13],
    [1, -7, 19, -39, 34, 11, 42, 15],
  ],
};

// Spacing is measured along the normal, so the shine rolls around the
// lock even when the direction changes mid-curl.
export function hairLight(id: HairStyleId): Paint {
  const saved = paintings.get(id);
  if (saved) return saved;
  const { brush, curves } = hairGuides[id];
  const [width, length, spacing] = brushes[brush];
  const paint: Paint = {
    shade: "",
    edge: "",
    sheen: "",
    flecks: "",
    glints: "",
    threads: "",
    body: "",
    rim: "",
  };
  const braid = id === "side-braid" || id === "braided-crown";
  const tight = id === "crew-cut";
  curves.forEach((curve, i) => {
    const compact = Math.hypot(curve[6] - curve[0], curve[7] - curve[1]) < 18;
    const w = width * (compact ? 0.72 : 1);
    const side = spacing * (i % 3 === 1 ? -1 : 1);
    const woven = braid && (id === "side-braid" ? curve[1] > 58 : i >= 10);
    const cut =
      tight ||
      (curve[0] > 27 &&
        curve[1] > -6 &&
        ["fade", "taper-fade", "undercut", "textured-crop"].includes(id));
    const t = 0.39 + ((i * 11) % 7) * 0.03;
    paint.shade += stroke(curve, 0.48, 0.96, -side * w, w * (woven ? 5 : 3.9));
    paint.edge += stroke(curve, 0.5, 0.985, 0, w * (woven ? 1.7 : 1.02));
    if (cut) {
      paint.threads += stroke(curve, 0.43, 0.58, side, w * 0.75);
      return;
    }
    paint.sheen += stroke(curve, t, 0.79, 2.1 * side * w, w * (woven ? 5.2 : 3.85));
    if (!compact) paint.threads += stroke(curve, t + 0.06, 0.55, side * 1.38 * w, w * 0.49);
    if (woven || brush === "curls" || i % 3 === 1) {
      paint.glints += stroke(curve, t, length * 1.4, side * 2.6 * w, 1.31 * w);
      paint.glints += stroke(curve, t + 0.06, length * 0.85, side * 3.9 * w, 0.7 * w);
    }
  });
  // Reserve the richest highlights and darkest seams for the big sections.
  accents[id].forEach((curve, i) => {
    const w = tight ? 0.53 : brush === "curls" ? 0.76 : brush === "straight" ? 1.14 : 1;
    const side = (curve[6] > curve[0] ? -1 : 1) * w;
    const t = [0.34, 0.55, 0.48, 0.38, 0.47][i % 5]!;
    const span = brush === "straight" ? 0.36 : brush === "curls" ? 0.22 : 0.295;
    paint.shade += stroke(curve, 0.49, 0.99, -2.5 * side, 6.1 * w);
    paint.body += stroke(curve, 0.47, 0.93, 3.6 * side, 9.2 * w);
    paint.rim += stroke(curve, 0.5, 0.998, 0, 1.76 * w);
    paint.edge += stroke(curve, 0.38, 0.68, -2.45 * side, 0.73 * w);
    paint.sheen += stroke(curve, t, 0.63, 3.05 * side, 5.4 * w);
    paint.threads += stroke(curve, 0.49, 0.78, 1.42 * side, 0.55 * w);
    paint.threads += stroke(curve, t, span * 1.52, 4.01 * side, 0.43 * w);
    paint.edge += stroke(curve, t + 0.11, 0.61, 5.06 * side, 0.61 * w);
    if ((i % 3 === 2 && brush !== "curls") || tight) return;
    // Break the band at the edges instead of a straight white stripe.
    paint.flecks += stroke(curve, t, span, 2.68 * side, 1.05 * w);
    paint.flecks += stroke(curve, t - 0.04, span * 0.54, 3.59 * side, 1.12 * w);
    paint.flecks += stroke(curve, t + 0.025, span * 0.74, 4.51 * side, 0.86 * w);
    paint.flecks += stroke(curve, t + 0.052, span * 0.32, 5.84 * side, 0.72 * w);
    paint.glints += stroke(curve, t - 0.065, span * 0.33, 7 * side, 0.63 * w);
  });
  // Distinct short fibers give close fades a softer finish at the temples.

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
    // Clipped hair grows up from the hairline. Vary the pitch in each
    // staggered row so the short bristles don't form a repeated pattern.
    for (let row = 0; row < 10; row++)
      for (let col = 0; col < 24; col++) {
        const x = 2.46 * col - 28 + Math.sin(11 * row + col * 9) * 0.88;
        const y = -4.4 - row * 2.4 + 0.009 * x * x + Math.sin(x * 1.7 + row) * 1.3;
        if (y > -2) continue;
        const lean = round(x * 0.046 + 0.54 * Math.cos(row * 7 + col * 4));
        const h = round(1.9 + 0.6 * Math.sin(x + row));
        const mark = `M${round(x)} ${round(y)}q${round(lean - 0.32)} -1 ${lean} -${h}q.43 1 ${-lean} ${h}Z`;
        if ((col + row * 3) % 7 === 0) paint.glints += mark;
        else if ((col + row * 2) % 3 === 1) paint.sheen += mark;
        else paint.shade += mark;
      }
  }
  paintings.set(id, paint);
  return paint;
}
