import { useId } from "react";
import { type BartenderLook, hairColorFor, skinColorFor } from "@/lib/bartender";
import { mixHex } from "./bartenderHair";
import { Gaze, Lips } from "./Illustration";

const ink = "#100a09";
const mirror = "translate(120 0) scale(-1 1)";
// Share the actual temple width with the hair layer, including slider adjustments.
export function faceGeometry(l: BartenderLook) {
  // Temple, cheek, lower jaw, jaw height, chin width and chin height.
  const [temple, cheek, jaw, line, chin, length] = (
    {
      oval: [26, 22.6, 17.8, 77, 5, 88],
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
  const path = `M60 17Q${60 + w} 17 ${60 + w} 49 C${60 + w} 61 ${60 + k} ${line - 5} ${60 + j} ${line} C${60 + j - corner} ${line + 4} ${60 + chin} ${h} 60 ${h} C${60 - chin} ${h} ${60 - j + corner} ${line + 4} ${60 - j} ${line} C${60 - k} ${line - 5} ${60 - w} 61 ${60 - w} 49Q${60 - w} 17 60 17Z`;

  return { path, templeWidth: w };
}

export function StudioFace({ look: l }: { look: BartenderLook }) {
  const id = useId().replace(/\W/g, "") + "portrait";
  const s = skinColorFor(l);
  const { path, templeWidth } = faceGeometry(l);
  const eyebrow = [
    "M38 48 Q43 42 53 46 C55.6 47 55.5 50.5 52 49 Q44 46 38 48",
    "M40 47 L54 46 Q57 50 52 49Z",
    "M39 48 Q44 41 54 45 Q58 51 52 49 Q46 46 39 48",
    "M40 47 Q44 39 55 45 Q56 49 53 47 Q46 42 40 47",
    "M40 47 L45 43 L55 47 Q56 50 53 49 L45 46Z",
  ];
  return (
    <>
      <defs>
        <radialGradient id={id} cx=".49" cy=".59" r=".52">
          <stop stopColor={mixHex(s, "#ffc49f", 0.28)} />
          <stop offset=".54" stopColor={s} />
          <stop offset=".91" stopColor={mixHex(s, "#9c3519", 0.19)} />
          <stop offset="1" stopColor={mixHex(s, "#642316", 0.52)} />
        </radialGradient>
        <radialGradient id={id + "rouge"}>
          <stop stopColor="#ce452e" stopOpacity=".32" />
          <stop offset="1" stopColor="#e13e24" stopOpacity="0" />
        </radialGradient>
      </defs>
      {[0, 1].map((i) => (
        <g key={i} transform={(i ? mirror : "") + " translate(" + (26 - templeWidth) + " 0)"}>
          <path
            d="M36 61 C30 48 25 63 34 69 Q38 71 40 68"
            fill={mixHex(s, "#c15029", 0.22)}
            stroke={ink}
            strokeWidth="1.1"
          />
          <path
            d="M30.4 61 Q30 55.6 34 59.5 L36 64 Q31.7 59.7 33.2 63.6 Q33.7 65.4 35 66 Q30.4 64 32 59.3Z"
            fill={mixHex(s, ink, 0.69)}
          />
        </g>
      ))}
      <path d={path} fill={"url(#" + id + ")"} stroke={ink} strokeWidth="1.34" />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? mirror : undefined}>
          <ellipse
            cx="44"
            cy="67"
            rx="10"
            ry="6"
            fill={"url(#" + id + "rouge)"}
            opacity={(l.blush ?? 65) / 65}
          />
          <path
            d="M42 67l-.63 1.05M43.8 67l-.65 1M45.2 67l-.6 1"
            stroke="#b23a24"
            opacity={(l.blush ?? 65) * 0.005}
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
                : l.expression === "sad"
                  ? "rotate(-16 48 47)"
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
      <Gaze look={l} />
      <ellipse cx="60" cy="68" rx="3.2" ry="3.5" fill={"url(#" + id + "rouge)"} />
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
      <Lips look={l} />
    </>
  );
}
