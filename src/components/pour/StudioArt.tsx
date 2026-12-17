import { useId } from "react";
import { type BartenderLook, hairColorFor, skinColorFor } from "@/lib/bartender";
import { mixHex } from "./bartenderHair";
import { Gaze, Lips } from "./Illustration";

const ink = "#100a09";
const mirror = "translate(120 0) scale(-1 1)";
// Share the actual temple width with the hair layer, including slider adjustments.
export function faceGeometry(l: BartenderLook, turned = false) {
  // Temple, cheek, lower jaw, jaw height, chin width and chin height.
  const [temple, cheek, jaw, line, chin, length] = (
    {
      oval:
        l.presentation === "male"
          ? [25.9, 23.4, 20.95, 75, 6.6, 90.65]
          : [26, 23.8, 18.8, 77, 4.2, 89.6],
      taper: [26.5, 23.8, 15, 77, 3.5, 88],
      peach: [28, 26, 19.5, 77, 8, 85],
      sculpt: [27, 25, 21.5, 76, 8, 89],
      round: [29, 28, 21, 76, 12, 85],
      square: [27, 26.5, 23, 78, 13, 86],
      heart: [28.5, 25, 15, 76, 3, 86],
      long: [25, 23, 18, 80, 7, 92],
      soft: [27, 25, 20, 76, 7, 87],
      diamond: [25.5, 27, 16, 76, 5, 88],
    } as const
  )[l.face];
  const width = ((l.width ?? 50) - 50) * 0.039;
  const w = temple + width,
    k = cheek + width + ((l.cheek ?? 50) - 50) * 0.051;
  const j = Math.min(k - 1, jaw + width + ((l.jaw ?? 50) - 50) * 0.069);
  const h = length + ((l.height ?? 50) - 50) * 0.057;
  const corner = l.face === "square" || l.face === "sculpt" ? 2 : 4.6;
  const rounded = `M60 17Q${60 + w} 17 ${60 + w} 49 C${60 + w} 61 ${60 + k} ${line - 5} ${60 + j} ${line} C${60 + j - corner} ${line + 4} ${60 + chin} ${h} 60 ${h} C${60 - chin} ${h} ${60 - j + corner} ${line + 4} ${60 - j} ${line} C${60 - k} ${line - 5} ${60 - w} 61 ${60 - w} 49Q${60 - w} 17 60 17Z`;

  // Classic Sweep has a continuous cheek-to-jaw curve, then a shallow,
  // broad chin. Mirror both halves around the same chin and temple anchors.
  if (!turned && l.presentation === "male" && l.face === "oval") {
    const bend = j - 4;
    const rise = (h - line) * 0.35;
    const base = h - 2.25;
    const maleOval = [
      `M60 17 Q${60 + w} 17 ${60 + w} 49`,
      `C${60 + w} 58 ${60 + k} ${line - 7} ${60 + j} ${line}`,
      `C${60 + j - 0.8} ${line + 2.3} ${60 + bend + 1.8} ${line + rise - 1.4} ${60 + bend} ${line + rise}`,
      `L${60 + chin} ${base} C64.35 ${h - 0.5} 63.5 ${h} 60 ${h}`,
      `C56.5 ${h} 55.65 ${h - 0.5} ${60 - chin} ${base} L${60 - bend} ${line + rise}`,
      `C${60 - bend - 1.8} ${line + rise - 1.4} ${60 - j + 0.8} ${line + 2.3} ${60 - j} ${line}`,
      `C${60 - k} ${line - 7} ${60 - w} 58 ${60 - w} 49 Q${60 - w} 17 60 17Z`,
    ].join(" ");
    return { path: maleOval, templeWidth: w };
  }
  const end = 1.3;
  const edge = 3.7;
  const model = `M60 17Q${60 + w} 17 ${60 + w} 49C${60 + w} 57 ${60 + k} ${line - 5} ${60 + j} ${line}Q${60 + j - 1} ${line + 1.89} ${60 + j - edge} ${line + edge * 0.92}L${60 + chin + 1.2} ${h - 1.98} Q${60 + end + 0.9} ${h + 0.08} ${60 + end} ${h + 0.08}Q60 ${h + 0.45} ${60 - end} ${h + 0.08}Q${60 - end - 0.9} ${h + 0.08} ${60 - chin - 1.2} ${h - 1.98}L${60 - j + edge} ${line + edge * 0.92} Q${60 - j + 1} ${line + 1.89} ${60 - j} ${line}C${60 - k} ${line - 5} ${60 - w} 57 ${60 - w} 49Q${60 - w} 17 60 17Z`;
  if (turned) {
    // On the three-quarter view the far cheek is foreshortened. Keep the
    // temples anchored so face width, jaw and height remain adjustable.
    const tip = 67.3,
      far = 60 + w;
    const jawX = Math.max(tip + 6, Math.min(far - 0.55, 64.6 + j * 0.95));
    const path = `M60 17Q${far} 17 ${far} 49 C${far} 62 ${62 + k} 67 ${jawX} ${line - 2} Q${jawX - 0.5} ${line} ${jawX - 2} ${line + 1.8} L${tip + chin * 0.56} ${h - 1.1} Q${tip} ${h + 0.6} ${tip - chin * 0.8} ${h - 0.3} C${tip - chin - 5} ${h - 1.6} ${61 - j} ${line + 4} ${60 - j} ${line - 1} Q${60 - w} 62 ${60 - w} 49Q${60 - w} 17 60 17Z`;
    return { path, templeWidth: w };
  }
  return { path: l.face === "oval" ? model : rounded, templeWidth: w };
}

export function StudioFace({ look: l, turned = false }: { look: BartenderLook; turned?: boolean }) {
  const id = useId().replace(/\W/g, "") + "portrait";
  const male = l.presentation === "male";
  const s = mixHex(skinColorFor(l), "#663019", 0.057);
  const { path, templeWidth } = faceGeometry(l, turned);
  const eyebrow = [
    male
      ? "M36.9 48.9Q40.4 44.1 45.1 44.95Q51.6 45.51 54.1 47.2Q55.1 48.21 54.45 50.22Q54.2 50.62 52.6 50.2Q45.15 46.6 36.9 48.9"
      : "M37.3 49.6Q43.5 44.72 52.2 48.9Q55.14 49.74 54.1 51.9Q53.72 52.5 52.3 51.83Q45.61 48.53 37.3 49.6",
    "M40 47 L54 46 Q57 50 52 49Z",
    "M39 48 Q44 41 54 45 Q58 51 52 49 Q46 46 39 48",
    "M40 47 Q44 39 55 45 Q56 49 53 47 Q46 42 40 47",
    "M40 47 L45 43 L55 47 Q56 50 53 49 L45 46Z",
  ];
  return (
    <>
      <defs>
        <radialGradient id={id} cx=".5" cy=".7" r=".63">
          <stop stopColor={mixHex(s, "#ffcb9d", 0.17)} />
          <stop offset=".46" stopColor={s} />
          <stop offset=".79" stopColor={mixHex(s, "#973719", 0.23)} />
          <stop offset="1" stopColor={mixHex(s, "#642316", 0.52)} />
        </radialGradient>
        <radialGradient id={id + "rouge"}>
          <stop stopColor="#ce452e" stopOpacity=".32" />
          <stop offset="1" stopColor="#e13e24" stopOpacity="0" />
        </radialGradient>
      </defs>
      {(turned ? [0] : [0, 1]).map((i) => (
        <g
          key={i}
          transform={(i ? mirror : "") + " translate(" + ((male ? 27 : 26) - templeWidth) + " 0)"}
        >
          <path
            d={
              male
                ? "M36 55C32 45 23.1 51.15 27.05 60.91Q30.8 70.05 37 69L39 65"
                : "M36 58C32 48.7 23.25 57.2 29.3 66Q33.4 72.18 38 70.3L39 65"
            }
            fill={mixHex(s, "#c15029", 0.22)}
            stroke={ink}
            strokeWidth="1.55"
          />
          <path
            d={
              male
                ? "M28 58Q28.6 49.3 33.4 55.65L36.36 64.6L32.5 60.2Q32.4 63 34 65.1Q30 62.38 31 57.3Q30.1 53.8 28 58"
                : "M29 61Q29.2 54.63 33.6 59L36.1 65Q32.4 61.47 33.4 64.8L35.3 67.2Q31.6 65.65 31.31 61.63Q30.9 58.65 29 61"
            }
            fill={mixHex(s, ink, 0.69)}
          />
        </g>
      ))}
      <path
        d={path}
        fill={"url(#" + id + ")"}
        stroke={ink}
        strokeWidth={male ? (l.face === "oval" ? 2.21 : 1.88) : 1.6}
      />
      {[0, 1].map((i) => (
        <g
          key={i}
          transform={
            turned
              ? i
                ? "translate(111.2 0) scale(-.71 1)"
                : "translate(11 0) scale(.955 1)"
              : i
                ? mirror
                : undefined
          }
        >
          <ellipse
            cx="44"
            cy={male ? 64.4 : 67}
            rx="10"
            ry="6"
            fill={"url(#" + id + "rouge)"}
            opacity={(l.blush ?? 65) / (male ? 170 : 115)}
          />
          <path
            d="M42 67l-.63 1.05M43.8 67l-.65 1M45.2 67l-.6 1"
            stroke="#b23a24"
            opacity={(l.blush ?? 65) * (male ? 0.0005 : 0.002)}
            strokeWidth=".32"
          />
          {l.freckles === 1 && (
            <path
              stroke="#82351e"
              strokeLinecap="round"
              strokeWidth=".8"
              opacity=".6"
              d="M43 65h.1 M46 66h.1 M49 65h.1 M51 67h.1 M47 68h.1"
            />
          )}
          <path
            d={eyebrow[l.brow ?? 0]}
            transform={
              l.expression === "angry"
                ? "rotate(15 48 47)"
                : l.expression === "sad" || l.expression === "shy"
                  ? "rotate(-16 48 47)"
                  : l.expression === "serious"
                    ? "rotate(6 48 47)"
                    : l.expression === "surprised"
                      ? "translate(0 -3)"
                      : undefined
            }
            fill={mixHex(hairColorFor(l), ink, 0.94)}
            stroke={ink}
            strokeWidth=".38"
          />
        </g>
      ))}
      <Gaze look={l} turned={turned} />

      <defs>
        <linearGradient id={id + "nose"}>
          <stop stopColor={mixHex(s, "#76210d", 0.83)} />
          <stop offset=".41" stopColor={mixHex(s, "#994229", 0.65)} />
          <stop offset="1" stopColor={s} stopOpacity=".05" />
        </linearGradient>
      </defs>
      <g transform={turned ? "translate(10 1)" : male ? undefined : "translate(0 1)"}>
        <ellipse cx="60" cy="69.1" rx="4.5" ry="3.3" fill={"url(#" + id + "rouge)"} />
        {(l.nose ?? 0) === 0 ? (
          <>
            <path
              d={
                turned
                  ? "M58 63.8Q60.16 68.3 62.3 69.26Q61.1 71.3 57.2 70.5Z"
                  : male
                    ? "M58.98 57.7Q58.9 60.6 56.48 68.1Q55.9 69.7 58.4 70.73L62.1 71.2L61 63Z"
                    : "M59.8 65Q58.7 66 57.5 69Q57.4 70.7 60.55 70.94L61.2 66Z"
              }
              fill={"url(#" + id + "nose)"}
            />
            <path
              d={
                male
                  ? "M56.86 67.63Q56.82 69.15 59.75 69.97L59.49 71.05Q56.26 70.1 56.86 67.63M60.6 70.84Q61.7 69.1 63.55 69.5Q62.58 70.95 60.6 70.84"
                  : "M57.45 69.3Q59.36 70.35 59.4 71Q57.24 70.65 57.45 69.3M60.6 71Q61.45 69.67 62.95 69.57Q62.22 70.9 60.6 71"
              }
              fill={mixHex(s, "#350b06", 0.9)}
            />
            <ellipse cx="60.5" cy="68.28" rx=".86" ry=".62" fill="#ffdeb0" opacity=".8" />
          </>
        ) : (
          <>
            <path
              d={
                [
                  "M57.5 70 Q58.5 69.5 59.1 70.45 M60.9 70.45 Q61.5 69.5 62.5 70",
                  "M60 64 Q58 68 60 69",
                  "M60 63 Q56 70 62 69",
                  "M57 68 Q60 71 63 68",
                  "M60 62 L58 68 Q60 70 63 68",
                ][l.nose ?? 0]
              }
              stroke={mixHex(s, "#4e1109", 0.73)}
              fill="none"
              strokeWidth=".82"
              strokeLinecap="round"
            />
            <ellipse cx="60" cy="67.6" rx=".80" ry=".52" fill="#ffe0b2" opacity=".75" />
          </>
        )}
      </g>
      <g transform={turned ? "translate(68.5 0) scale(.8 1) translate(-60 0)" : undefined}>
        <Lips look={l} />
      </g>
    </>
  );
}
