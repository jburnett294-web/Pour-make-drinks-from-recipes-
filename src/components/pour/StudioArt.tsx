import { useId } from "react";
import { type BartenderLook, hairColorFor, skinColorFor } from "@/lib/bartender";
import { mixHex as mix } from "./bartenderHairCore";
import { Gaze, Lips } from "./Illustration";
import { faceGeometry } from "./faceGeometry";

const ink = "#090302";
const mirror = "translate(120 0) scale(-1 1)";
// Brow shapes are centred on the eyes so changing the gap or turning
// the head moves the whole expression together.
const brows = [
  "M-8.52 1.39C-6.28 -1.94 .75 -3.6 4.92 -1.36 C7.12 -.26 6.8 2.93 4.47 2.06Q-2.5 -.24 -8.77 3.9Q-10 4.05 -8.52 1.39Z",
  "M-7.6 1.3 Q-5.2 -1.24 5.4 -1.56 Q7.3 -1.5 6.7 .53 Q6.45 1.45 5 1.38 Q-2 .4 -6.75 2.28 Q-8.1 2.75 -7.6 1.3Z",
  "M-8 1Q-2.58 -4.29 4.89 -2.36C7.92 -1.75 7.5 2 5.49 2.23Q-1 .52 -7.12 2.7 Q-9 2.85 -8 1Z",
  "M-8 1.7Q-4 -4.1 4.8 -2.4C7.94 -1.8 6.27 1.1 4.6 .46 Q-2 -2.05 -7 2.7 Q-9 3.5 -8 1.7Z",
  "M-8 2 Q-6 -2.6 -3.7 -2.95 L5.45 -.6 C8 .2 7 3.5 4.8 2.64 L-3 -.15 Q-5 -.47 -7.12 2.65 Q-8.5 3.5 -8 2Z",
];
const noses = [
  "M-1.72 -.54 C-1.09 .47 .64 .96 1.71 -.48",
  "M-1.4 -.1 Q-.45 -.98 .8 -.3 Q1.3 .15 .65 .73",
  "M-.44 -2.2 Q-3.44 .37 .3 .67 Q1.69 .65 2.19 -.52",
  "M-2.17 -.37 Q-1.45 1.8 .21 1.13 Q1.93 .84 2.19 -.65",
  "M.67 -2.4L-.51 -.57Q-.92 .3 1.7 .18",
];
export function StudioFace({ look: l }: { look: BartenderLook }) {
  const id = "face" + useId().replace(/\W/g, "");
  const male = l.presentation === "male";
  const s = skinColorFor(l);
  const { path, templeWidth } = faceGeometry(l);
  const e = l.expression;
  const gap = ((l.eyeGap ?? 50) - 50) * 0.036;
  const browInk = mix(ink, hairColorFor(l), l.hairTone < 16 ? 0.039 : 0.248);
  const facialShadow = mix(s, "#802509", 0.3);
  const dy = ((l.height ?? 50) - 50) * 0.028;
  const arch = e === "angry" ? 18 : e === "sad" || e === "shy" ? -17 : e === "serious" ? 8 : 0;
  const rise =
    e === "surprised"
      ? -2.8
      : e === "laugh"
        ? -1.55
        : e === "angry"
          ? 1.62
          : e === "sleepy"
            ? 1
            : 0;
  return (
    <g data-feature="face">
      <defs>
        <radialGradient id={id} cx=".49" cy=".573" r=".553">
          <stop stopColor={mix(s, "#ea8950", 0.19)} />
          <stop offset=".61" stopColor={mix(s, "#f28851", 0.18)} />
          <stop offset=".89" stopColor={mix(s, "#d55325", 0.14)} />
          <stop offset="1" stopColor={facialShadow} />
        </radialGradient>
        <radialGradient id={id + "rose"}>
          <stop stopColor="#ee7650" stopOpacity=".73" />
          <stop offset="1" stopColor="#eb6925" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id + "glow"}>
          <stop stopColor="#fff3cd" stopOpacity=".32" />
          <stop offset="1" stopColor="#fff0de" stopOpacity="0" />
        </radialGradient>
        <clipPath id={id + "cut"}>
          <path d={path} />
        </clipPath>
      </defs>
      {[0, 1].map((i) => (
        <g key={i} transform={(i ? mirror : "") + " translate(" + (26 - templeWidth) + " 0)"}>
          <path
            d="M36.4 57 C32 52.8 26.6 54.6 27.45 61.57 C27.98 67.91 32.49 74.3 38.8 73.89L40 64Z"
            fill={mix(s, "#cf5a22", 0.22)}
            stroke={ink}
            strokeWidth="2"
          />
          <path
            d="M29.94 62.6C29.09 56.31 33.58 56 35.69 62.3L36.73 68.39Q33.24 67.37 32.19 63.09Q33.39 64.22 33.68 63.55Q32.14 57.34 29.94 62.6Z"
            fill={mix(s, "#882008", 0.62)}
          />
        </g>
      ))}
      <path
        d={path}
        fill={"url(#" + id + ")"}
        stroke={ink}
        strokeWidth="2.52"
        strokeLinejoin="round"
      />
      <g clipPath={"url(#" + id + "cut)"}>
        <path d={path} fill="none" stroke="#e99254" strokeWidth="5.9" opacity=".10" />
        <ellipse cx="60.5" cy="85.6" rx="17.2" ry="8" fill={"url(#" + id + "glow)"} opacity=".42" />
        <ellipse
          cx="56.5"
          cy="41.5"
          rx="20.1"
          ry="15"
          fill={"url(#" + id + "glow)"}
          opacity=".14"
        />
        {[0, 1].map((i) => (
          <g key={i} transform={i ? mirror : undefined}>
            <ellipse
              cx="41.8"
              cy="69"
              rx="13.2"
              ry="9.4"
              fill={"url(#" + id + "rose)"}
              opacity={(l.blush ?? 65) / 136}
            />
            <ellipse
              cx="45.7"
              cy="69.55"
              rx="7.6"
              ry="4.1"
              fill={"url(#" + id + "glow)"}
              opacity=".29"
            />
            {l.freckles === 1 && (
              <path
                stroke={mix(s, "#722109", 0.7)}
                strokeLinecap="round"
                strokeWidth="1.22"
                d="M42.3 66.7h.03 M45 68.5h.05 M47.5 66.55h.04 M50.3 68.1h.04 M42.6 70h.01"
              />
            )}
            <path
              d={brows[l.brow ?? 0]}
              stroke={ink}
              strokeWidth=".54"
              fill={browInk}
              strokeLinejoin="round"
              transform={`translate(${47 - gap + (i ? -0.85 : 0.06)} ${47.22 + rise - i * 0.14 + (e === "smirk" && i ? -2 : 0)}) rotate(${arch}) scale(1.12 ${male ? 1 : 0.84})`}
            />
          </g>
        ))}
      </g>
      <g transform="translate(60.55 2.51) scale(1.019 1) translate(-60 0)">
        <Gaze look={l} />
      </g>
      <g
        transform={`translate(60.33 ${(male && l.facialHair !== "none" ? 69.54 : 72.56) + dy * 0.6})`}
      >
        <ellipse rx="4.2" ry="2.7" fill={"url(#" + id + "rose)"} opacity=".28" />
        <path
          d={noses[l.nose ?? 0]}
          stroke={mix(s, "#8f2c0a", 0.635)}
          strokeWidth={l.nose ? 1.46 : 2.21}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <Lips look={l} />
    </g>
  );
}
