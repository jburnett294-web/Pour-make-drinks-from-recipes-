// Shapes are drawn on the same 120-unit artboard as the face. The cheek
// contours follow the head sliders, while the centre stays tied to the lips.
import { useId } from "react";
import type { BartenderLook } from "@/lib/bartender";
import { faceGeometry } from "./faceGeometry";
import { hairPigments } from "./hairPigments";
import { stroke } from "./hairLight";
import type { LockGuide } from "./strandArt";

const ink = "#150c0c";
const mirror = "translate(120 0) scale(-1 1)";

type Section = { shape: string; locks: LockGuide[] };
const sideburn: Section = {
  shape:
    "M33.9 48 Q37.7 51 36.9 57 C36.3 61 39.1 65 39.3 70 L38 68 Q38.2 72 39.3 74 Q34.4 71 34 62 L33.4 63 Q32.4 58 33.9 48Z",
  locks: [
    [34, 49, 34, 61, 37, 59, 38, 68],
    [33.8, 55, 33.4, 66, 36, 67, 38, 73],
  ],
};
const chops: Section = {
  shape:
    "M34 49 Q36.8 50 36.7 57 C37 65 44 69 48 71 Q46 72 44.8 71 C48 74 50 78 49.8 83 L48.3 81 L48.9 85 Q42 85 37 76 L36.8 77 C33.8 70 33 59 34 49Z",
  locks: [
    [35, 55, 35, 65, 44, 70, 46, 72],
    [36, 61, 37, 71, 46, 71, 49, 82],
    [34, 61, 35, 75, 43, 75, 47, 84],
    [35, 70, 38, 80, 45, 81, 46, 85],
  ],
};
const moustache: Section = {
  shape:
    "M60 72 C57.3 70.5 53.4 70.8 50.9 72.7 C48.6 74.5 47.9 76.1 45.5 75.6 Q46.8 78.4 50.6 76.9 L49.6 77.9 C53.3 77 53.6 74.2 57 74.4 Q59 74.4 60 73.3 Q61 74.4 63 74.4 C66.4 74.2 66.7 77 70.4 77.9 L69.4 76.9 Q73.2 78.4 74.5 75.6 C72.1 76.1 71.4 74.5 69.1 72.7 C66.6 70.8 62.7 70.5 60 72Z",
  locks: [
    [60, 72.3, 54, 69.8, 50.7, 76.6, 46.5, 76.2],
    [59, 72.7, 54, 72, 53, 76.1, 49.7, 76.7],
    [60, 72.3, 59.4, 74, 55.5, 72.9, 53, 75.2],
  ],
};
const handlebar: Section = {
  shape:
    "M60 72.1 C53.1 68.1 50 76.4 44.6 75.1 C41.6 74.3 42.8 70.6 45 72 Q43.6 69.5 41.7 71.1 C38.2 74.2 42.8 79.3 48.6 77.8 C53.5 76.6 53.4 74 57.2 74.5 Q59 74.7 60 73.5 Q61 74.7 62.8 74.5 C66.6 74 66.5 76.6 71.4 77.8 C77.2 79.3 81.8 74.2 78.3 71.1 Q76.4 69.5 75 72 C77.2 70.6 78.4 74.3 75.4 75.1 C70 76.4 66.9 68.1 60 72.1Z",
  locks: [
    [60, 72.3, 54, 69.3, 51, 77, 44, 75.8],
    [58, 73, 54, 71.9, 50, 79.2, 43.2, 76.6],
    [48, 77, 42, 78, 40, 74, 42.6, 71.2],
  ],
};
const pencil: Section = {
  shape:
    "M60 73 Q52.8 70.9 48.6 75.9 C51.6 73.9 56 74.6 60 73.8 C64 74.6 68.4 73.9 71.4 75.9 Q67.2 70.9 60 73Z",
  locks: [[60, 73.4, 54, 72.4, 50, 74, 48.7, 76]],
};
const walrus: Section = {
  shape:
    "M60 71.8 C54 69.4 48 71.5 46.7 76.8 L46 80.8 L47.6 79.3 L47.4 81.4 Q50.4 79.9 51 77 Q51.7 78 51.4 78.3 Q53.4 74.6 56 74.8 Q58.4 75 60 73.8 Q61.6 75 64 74.8 Q66.6 74.6 68.6 78.3 Q68.3 78 69 77 Q69.6 79.9 72.6 81.4 L72.4 79.3 L74 80.8 L73.3 76.8 C72 71.5 66 69.4 60 71.8Z",
  locks: [
    [60, 72.1, 53, 69.5, 47.7, 74.1, 46, 80],
    [58, 72, 51.5, 70, 49, 78.6, 47, 80.8],
    [60, 72, 55, 74.2, 53, 70.8, 50, 78.8],
    [60, 72.5, 58.3, 75, 54, 72.4, 52, 77.5],
  ],
};
const patch: Section = {
  shape:
    "M60 82.6 Q57 81.8 55.8 83.1 Q56 86.7 58.7 87.3 L58.6 86.3 L60.4 88.2 Q64.2 85 64.1 83.1 Q62 81.8 60 82.6Z",
  locks: [
    [56, 82.6, 58.5, 83, 56.4, 85.1, 60.4, 87.6],
    [59.3, 82.5, 58.5, 84.2, 60.8, 85.7, 60.1, 87.7],
  ],
};
const goatee: Section = {
  shape:
    "M60 82.6 Q55 81.7 52.9 83.7 Q50.8 89.8 55.3 92.4 L55.2 91 Q57 93 60.5 94 L60 92.7 Q63 93.4 65.3 91.1 L65 92.5 Q69 88.5 67.1 83.7 Q64.6 81.7 60 82.6Z",
  locks: [
    [52, 83, 52, 89, 56, 89, 58, 93],
    [55.5, 82, 53.6, 87.6, 59, 88.5, 59.7, 93.5],
    [59, 82, 57.4, 87, 61, 87, 60, 93],
  ],
};
const vanDyke: Section = {
  shape:
    "M60 82.8 Q55 81.9 53.8 84 Q52.4 87 53.6 92 L54 90.3 Q55 94 59.8 98.6 Q62.6 96.9 63 94 L63 95.6 Q67.5 92 66.3 83.9 Q65 82 60 82.8Z",
  locks: [
    [54, 83, 52, 88, 58, 91, 58, 96.5],
    [56, 82, 54, 89, 59.7, 88, 59.6, 98],
    [59, 82, 57, 86, 61, 91, 60, 95.5],
  ],
};
const circle: Section = {
  shape:
    "M60 82.7 C51 84 50 78 51 74 L48.8 74.9 C47.8 79.6 46.7 83.6 50.3 89 L50.3 87.5 Q53 92 57 92 L56.2 92.7 Q60.9 94.8 65.4 92 L65.1 92.9 Q69.6 91.4 71.2 86.1 Q72 82 71.2 74.9 L69 74 C70 78 69 84 60 82.7Z",
  locks: [
    [49, 74, 47.5, 83, 52, 84, 53, 90.3],
    [49.6, 76, 49.6, 87, 57.6, 85, 57.3, 92],
    [53, 82, 53.1, 87.6, 60, 87.5, 59.5, 94],
    [58.4, 82, 57.6, 86, 61, 89, 60.4, 92],
  ],
};
const strap: Section = {
  shape:
    "M34 49 C36.7 56 35 68 42 74 C48.8 80 51.5 85 58.3 84 L60 83.4 L61.7 84 C68.5 85 71.2 80 78 74 C85 68 83.3 56 86 49 C87 64 84.3 75 79 80 C75 84 67 92 60 92 Q56.6 92 53.6 90 C42.2 81 31.1 78 34 49Z",
  locks: [
    [34.4, 55, 34.7, 74, 43, 77, 48, 83.5],
    [36, 66, 41, 80, 51, 81, 54.7, 89],
    [47, 80, 53.5, 86.3, 57.6, 85.5, 59, 91.7],
    [56, 84, 58, 86, 59.8, 87, 60, 91],
  ],
};
const cheeks =
  "M60 82.9 C53 84.6 49 79.1 49.4 75.6 C45.2 72 38 70 36.6 59 L35.1 51 Q33.4 51.4 33.6 59";
const right = "Q86.6 51.4 84.9 51 L83.4 59 C82 70 74.8 72 70.6 75.6 C71 79.1 67 84.6 60 82.9Z";
const full: Section = {
  shape:
    cheeks +
    " C33.6 72 37 79.2 43 83 L42.4 81 Q47.5 89.4 54 91.4 L53.2 89.7 Q55.5 92.8 61 93.4 L60 92.3 Q64.8 93 68.2 89 L67.7 90.7 Q74.5 87.4 78 81.5 L77.8 83.2 C84.1 78.5 86.4 66 86.4 59 " +
    right,
  locks: [
    [34, 54, 36, 71, 41, 69, 46, 77],
    [35, 64, 37, 76, 49, 74, 51, 84],
    [35, 67, 39, 85, 50, 79, 54, 90],
    [42, 69, 49, 77, 44, 79, 54, 85],
    [48.3, 76, 48, 84, 57, 84, 57.9, 92],
    [52, 81, 52, 87, 59, 87, 60, 93.5],
    [58.3, 82, 57.2, 86.6, 60.6, 88, 60.2, 92],
  ],
};
const long: Section = {
  shape:
    cheeks +
    " C32.6 71.8 38 77.4 37.9 83.6 L39 81 C39 87.7 45.5 90.6 45.9 95.6 L46.7 93 Q49 100.5 56.9 102.8 L54 99.3 Q58.5 104 63.3 104.7 L61.5 103 Q67 102.5 70.6 96.4 L69.7 99.3 Q75 96.4 77.2 88 L77.4 91.6 Q82.5 85.6 81.8 79.6 L83 82.7 Q86.8 75 86.4 59 " +
    right,
  locks: [
    [34.8, 54, 34.6, 72, 45, 72, 43, 82],
    [34, 62, 35, 80, 42, 79, 43.7, 90],
    [36, 65, 39, 76, 51, 76, 49, 90],
    [39, 74, 42, 92, 55, 82, 54, 101],
    [42, 69, 48, 87, 56, 78, 55, 97],
    [48.7, 77, 45, 91, 62, 84, 58, 101],
    [47, 86, 49, 97, 61, 96, 61, 105],
    [56, 82, 53, 89, 62, 90, 59.6, 100],
    [59.4, 82, 58, 88, 60, 92, 60, 95],
  ],
};

const sections: Record<Exclude<BartenderLook["facialHair"], "none" | "stubble">, Section[]> = {
  sideburns: [sideburn],
  moustache: [moustache],
  handlebar: [handlebar],
  pencil: [pencil],
  walrus: [walrus],
  goatee: [goatee, moustache],
  circle: [circle, moustache],
  "van-dyke": [vanDyke, moustache],
  "soul-patch": [patch],
  "chin-strap": [strap, moustache],
  "mutton-chops": [chops],
  full: [full, moustache],
  "long-beard": [long, moustache],
};

const clamp = (x: number) => Math.max(0, Math.min(x, 1));
const number = (x: number) => Math.round(x * 100) / 100;
// A broad tapered ribbon and a finer line share the flow of each tuft.
// Fitting the silhouette and the guide points together keeps the edges
// clean at the extremes of the face sliders.
function texture(locks: LockGuide[], size: number) {
  let dark = "",
    line = "",
    lit = "",
    tips = "";
  locks.forEach((lock, i) => {
    const side = i % 3 === 1 ? 1 : -1;
    dark += stroke(lock, 0.53, 0.91, -side * 0.7 * size, 1.95 * size);
    line += stroke(lock, 0.52, 0.89, 0, 0.53 * size);
    lit += stroke(lock, 0.44, 0.77, side * 1.08 * size, 1.82 * size);
    tips += stroke(lock, 0.4 + (i % 3) * 0.09, 0.37, side * 0.93 * size, 0.46 * size);
    line += stroke(lock, 0.68, 0.55, -side * 1.38 * size, 0.29 * size);
    if (i % 2 === 0) tips += stroke(lock, 0.45, 0.21, side * 1.52 * size, 0.29 * size);
  });
  return { dark, line, lit, tips };
}

function whiskers() {
  let d = "";
  for (let row = 0; row < 24; row++) {
    for (let col = 0; col < 44; col++) {
      const x = 29.5 + col * 1.41 + ((row * 3.73 + col * 0.83) % 1.1);
      const y = 61 + row * 1.38 + ((col * 2.77 + row * 0.41) % 1);
      const lean = (60 - x) * 0.018 + Math.sin(col * 5.9 + row * 2.2) * 0.12;
      d +=
        "M" +
        number(x) +
        " " +
        number(y) +
        "q-.22 .45 " +
        number(lean) +
        " .84q.29 -.49 " +
        number(-lean) +
        " -.84Z";
    }
  }
  return d;
}
const stubbleMarks = whiskers();
export function FacialHairFront({ look }: { look: BartenderLook }) {
  const uid = "beard" + useId().replace(/\W/g, "");
  const style = look.facialHair;
  if (style === "none" || look.presentation !== "male") return null;
  const { base, shade, deep, satin, tip } = hairPigments(look);
  const { path, templeWidth, jawWidth, cheekWidth, chinY } = faceGeometry(look);
  const e = look.expression;
  const wide = e === "laugh" || e === "playful" || e === "grin" || e === "surprised";
  const dy = ((look.height ?? 50) - 50) * 0.028;
  const lip = dy + (wide ? 1.65 : 0.17);
  const moustacheY = dy + (wide ? -1.1 : e === "angry" || e === "sad" ? 0.55 : 0);
  if (style === "stubble") {
    return (
      <g data-beard={style}>
        <defs>
          <clipPath id={uid + "jaw"}>
            <path d={path} />
          </clipPath>
          <clipPath id={uid + "growth"}>
            <path
              d={`M25 55 Q35 65 42 69 C49 73 50 ${81 + lip} 60 ${81 + lip} C70 ${81 + lip} 71 73 78 69 Q85 65 95 55 L95 99 H25Z`}
            />
            <path d={moustache.shape} transform={`translate(0 ${moustacheY})`} />
          </clipPath>
          <linearGradient id={uid + "fade"} x2="0" y2="1">
            <stop stopColor={base} stopOpacity=".04" />
            <stop offset="1" stopColor={deep} stopOpacity=".27" />
          </linearGradient>
        </defs>
        <g clipPath={`url(#${uid}jaw)`}>
          <g clipPath={`url(#${uid}growth)`}>
            <path d={path} fill={`url(#${uid}fade)`} />
            <path d={stubbleMarks} fill={deep} opacity=".8" />
          </g>
        </g>
      </g>
    );
  }
  return (
    <g data-beard={style} strokeLinejoin="round">
      <defs>
        <linearGradient id={uid + "body"} x1=".1" y1="0" x2=".25" y2="1">
          <stop stopColor={shade} />
          <stop offset=".41" stopColor={base} />
          <stop offset=".68" stopColor={base} />
          <stop offset="1" stopColor={shade} />
        </linearGradient>
        <linearGradient id={uid + "lip"} x2="0" y2="1">
          <stop stopColor={base} />
          <stop offset=".31" stopColor={base} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
      </defs>
      {sections[style].map((art, index) => {
        const id = uid + index;
        const upper = art === moustache || art === pencil || art === handlebar || art === walrus;
        const single = art === sideburn || art === chops;
        const small = art === patch || art === goatee || art === vanDyke;
        function fit(x: number, y: number) {
          if (upper) {
            const compression = wide ? 0.72 : 0.87;
            return [
              x,
              71.96 +
                moustacheY +
                (y - 72) * compression +
                (e === "smirk" ? (60 - x) * 0.151 : 0) -
                clamp((11 - Math.abs(x - 60)) / 4) * clamp((y - 72) / 2) * 0.56,
            ];
          }
          if (small) return [x, y + lip + clamp((y - 84) / 9) * Math.max(-1, chinY - 90.65 - lip)];
          const distance = Math.abs(x - 60);
          const high = clamp((68 - y) / 10);
          const jaw = clamp((y - 65) / 12);
          const width =
            (templeWidth - 25.9) * high +
            (cheekWidth - 23.4) * (1 - high) * (1 - jaw) +
            (jawWidth - 20.95) * jaw * 0.75;
          const dx = Math.sign(x - 60) * width * clamp((distance - 12) / 10);
          const chin = clamp((y - 83) / 9);
          return [
            x + dx,
            y +
              (1 - chin) * lip * clamp((y - 76) / 6) * clamp((16 - distance) / 7) +
              chin * Math.max(art === long ? -3 : -4, chinY - 90.65),
          ];
        }
        const shape = art.shape.replace(/([\d.]+) ([\d.]+)/g, (_, x: string, y: string) =>
          fit(Number(x), Number(y)).map(number).join(" "),
        );
        const guides = art.locks.map(
          (c) =>
            [
              ...fit(c[0], c[1]),
              ...fit(c[2], c[3]),
              ...fit(c[4], c[5]),
              ...fit(c[6], c[7]),
            ] as LockGuide,
        );
        const { dark, lit, tips, line } = texture(
          guides,
          upper ? 0.62 : art === long ? 1.38 : art === patch ? 0.73 : 1,
        );
        const strands = (
          <g>
            <path d={dark} fill={deep} opacity=".84" />
            <path d={lit} fill={satin} opacity=".46" />
            <path d={line} fill={ink} opacity=".85" />
            <path d={tips} fill={tip} opacity=".4" />
          </g>
        );
        return (
          <g key={id}>
            <defs>
              <clipPath id={id + "cut"}>
                <path d={shape} />
              </clipPath>
              <g id={id}>
                <path d={shape} fill={`url(#${uid}${upper ? "lip" : "body"})`} />
                <g clipPath={`url(#${id}cut)`}>
                  {strands}
                  {!single && <g transform={mirror}>{strands}</g>}
                </g>
                <path d={shape} stroke={ink} strokeWidth={upper ? 0.83 : 1.22} fill="none" />
              </g>
            </defs>
            <use href={"#" + id} />
            {single && <use href={"#" + id} transform={mirror} />}
          </g>
        );
      })}
    </g>
  );
}
