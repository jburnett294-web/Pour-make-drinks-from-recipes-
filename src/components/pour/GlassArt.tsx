import { useContext, useId } from "react";
import type { GlassSkinId } from "@/lib/shop";
import { glassById, type Glass, type GlassId } from "@/lib/glasses";

import { GlassFinish, sampleGlass } from "@/lib/glassFinish";

const finishes = {
  lucky: ["#fff3d6", "#ffb4a3", "#e95979", "#aa415c"],
  kraken: ["#bdfcff", "#5994e9", "#5946b7", "#392385"],
  puffer: ["#fff8ad", "#ffc141", "#ff7946", "#bd5523"],
  lunar: ["#85fafa", "#6444ca", "#302471", "#332a82"],
  cherry: ["#ffedaa", "#ff9965", "#f7316a", "#b6204d"],
  frost: ["#f3ffff", "#81ebff", "#319bdc", "#275b93"],
};
const ink = "#281531";
function Star({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 -6Q1 -1 5 0Q1 1 0 6Q-1 1 -5 0Q-1 -1 0 -6"
      fill="#fffbd9"
      stroke="none"
    />
  );
}

export function CherryPair() {
  return (
    <g stroke="#47132b" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M-15 7Q0 -7 7 -29Q8 -15 15 4" fill="none" stroke="#402532" strokeWidth="5" />
      <path d="M-15 7Q0 -7 7 -29Q8 -15 15 4" fill="none" stroke="#85bd56" strokeWidth="2.3" />
      <path d="M6 -23Q-7 -39 -27 -23Q-10 -11 6 -23Z" fill="#20b376" />
      <path d="M-21 -24Q-8 -27 1 -23" stroke="#95ea71" fill="none" />
      {[-1, 1].map((i) => (
        <g key={i} transform={`translate(${i * 13} ${i * 2 + 12})`}>
          <path d="M0 -12C16 -20 21 4 7 13C-10 23 -25 -5 -10 -12Q-6 -15 0 -12" fill="#cc1249" />
          <ellipse cy="-3" rx="12.8" ry="10" fill="#ff3950" stroke="none" />
          <path d="M-10 -3Q-10 -8 -5 -8" strokeWidth="4" stroke="white" fill="none" />
        </g>
      ))}
    </g>
  );
}

function Figure({ skin }: { skin: GlassSkinId }) {
  switch (skin) {
    case "cherry":
      return <CherryPair />;
    case "lucky":
      return (
        <>
          {[-1, 1].map((i) => (
            <g key={i} transform={`scale(${i} 1)`}>
              <ellipse cx="20" cy="7" rx="7" ry="4" fill="#f7607c" opacity=".83" stroke="none" />
              <path d="M7 0Q13 -10 19 0" fill="none" strokeWidth="3.8" />
              <path d="M22 1l8 -3M24 5h7" fill="none" strokeWidth="1.6" />
            </g>
          ))}
          <path d="M-4 1Q0 -1 4 1L0 5Z" fill="#e74e67" />
          <path d="M-8 6Q-4 11 0 5Q5 11 8 6" fill="none" />
          <path d="M-25 19Q0 28 25 19L24 25Q0 33 -24 25Z" fill="#db2759" strokeWidth="1.4" />
          <circle cy="26" r="8" fill="#ffc232" />
          <path d="M-7 24H7M0 33V29" fill="none" />
          <circle cx="-2" cy="22" r="2" fill="#fff7c1" stroke="none" />
        </>
      );
    case "kraken":
      return (
        <>
          <path
            d="M-21 2C-33 -30 10 -41 21 -17Q25 -9 21 3C28 14 33 4 33 -3C39 8 32 22 17 15C24 25 32 24 34 19C34 32 11 34 8 17C1 33 -8 27 -9 17C-19 36 -37 29 -34 17Q-26 28 -18 14Q-38 20 -35 -1Q-29 14 -21 2Z"
            fill="#9961df"
          />
          <path
            d="M-19 -13Q-14 -30 4 -26C23 -23 22 4 15 5Q10 11 0 8Q-25 12 -19 -13"
            fill="#cf8aff"
            stroke="none"
          />
          <path d="M-14 -16Q-9 -23 -3 -22" fill="none" stroke="#ffe4ff" strokeWidth="4" />
          {[-1, 1].map((i) => (
            <g key={i}>
              <ellipse cx={i * 11} cy="-2" rx="3.6" ry="5" fill="#140e31" />
              <circle cx={i * 11 - 1} cy="-4" r="1.4" fill="white" stroke="none" />
              <ellipse cx={i * 15} cy="4" rx="4" ry="2" fill="#fa72a1" stroke="none" />
            </g>
          ))}
          <circle cy="5" r="4.6" stroke="#53295e" fill="#ff8faa" />
          <circle cy="5" r="2" stroke="none" fill={ink} />
          <g stroke="none" fill="#ffb9df">
            {[-24, -17, 0, 16, 23].map((x) => (
              <circle key={x} cx={x} cy={Math.abs(x) > 20 ? 25 : 20} r="2.3" />
            ))}
          </g>
        </>
      );
    case "puffer":
      return (
        <>
          <path d="M-27 10Q0 1 27 10L25 23Q0 31 -25 23Z" fill="#fff1b7" stroke="none" />
          {[-1, 1].map((i) => (
            <g key={i} transform={`scale(${i} 1)`}>
              <circle cx="15" cy="-4" r="9" fill="#fff7e2" />
              <circle cx="13" cy="-4" r="5.3" fill={ink} />
              <circle cx="11" cy="-6" r="2.2" fill="white" stroke="none" />
              <path d="M23 11Q34 2 36 14L34 24Q29 23 23 11" fill="#f98e28" />
              <path d="M24 12l8 4" fill="none" />
              <circle cx="17" cy="-20" r="2.1" fill="#c65b24" stroke="none" />
              <circle cx="9" cy="-23" r="2.6" fill="#c65b24" stroke="none" />
            </g>
          ))}
          <ellipse cy="7" rx="7.5" ry="6" fill="#fe8159" />
          <ellipse cy="7" rx="3.7" ry="2.3" stroke="none" fill={ink} />
        </>
      );
    case "lunar":
      return (
        <>
          <path
            d="M5 -27C-29 -4 -2 29 21 11C8 40 -34 25 -26 -7Q-21 -25 5 -27Z"
            fill="#ffbd49"
            stroke="#fff1ac"
            strokeWidth="2"
          />
          <path d="M-7 -20Q-33 2 -11 18" stroke="#fff4bc" strokeWidth="3.2" fill="none" />
          <path
            d="M14 -24L18 -15L28 -13L20 -7L21 3L13 -2L4 2L6 -8L0 -15L10 -16Z"
            stroke="#ffb244"
            fill="#ffefa0"
            strokeWidth="1.4"
          />
          <Star x={-28} y={-19} s={0.78} />
          <Star x={27} y={19} />
          <Star x={-4} y={4} s={0.7} />
        </>
      );
    case "frost":
      return (
        <>
          <path d="M-28 16C-39 -41 40 -43 28 16L36 24L25 21Q0 34 -25 21L-35 24Z" fill="#233155" />
          <path
            d="M0 -8C-23 -38 -33 19 -13 23Q0 30 15 23C36 10 21 -36 0 -8Z"
            fill="#fff4dc"
            stroke="none"
          />
          {[-1, 1].map((i) => (
            <g key={i}>
              <circle cx={i * 12} cy="-2" r="3" fill={ink} />
              <ellipse cx={i * 16} cy="5" rx="4.4" ry="2.2" fill="#ff92a2" stroke="none" />
            </g>
          ))}
          <path d="M0 0L6 4L0 8L-6 4Z" fill="#ffaf29" strokeWidth="1.6" />
          <path d="M-29 12Q0 19 29 12L31 20L19 22L23 32H11L9 23Q-9 25 -31 19Z" fill="#f24452" />
          <path d="M-14 17l-2 4M-6 18l-2 4M19 16l1 4" stroke="#ffeebd" strokeWidth="3" />
        </>
      );
    default:
      return null;
  }
}

// Scale both axes independently so round details stay circular on tall glasses.
// Clip the etching to the original bowl without changing its fill or capacity.
export function GlassArt({ glass, skin: preview }: { glass: Glass; skin?: GlassSkinId }) {
  const worn = useContext(GlassFinish),
    id = useId().replace(/:/g, "");
  const skin = preview ?? worn;
  if (!(skin in finishes)) return null;
  const [light, mid, base, line] = finishes[skin as keyof typeof finishes];
  const w = glass.topR - glass.topL,
    h = glass.floor - glass.rim,
    x = glass.topL + w / 2,
    y = glass.rim + h * (glass.bottomR - glass.bottomL < 10 ? 0.39 : 0.5);
  const scale =
    Math.min((w * glass.aspect) / 83, h / 78) * (glass.bottomR - glass.bottomL < 10 ? 0.88 : 1);
  const rim = glass.rim - 3;
  return (
    <g data-glass-art={skin} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none">
      <defs>
        <clipPath id={id + "ink"}>
          <path d={glass.clip} />
        </clipPath>
        <linearGradient id={id + "tint"} x2="0" y2="1">
          <stop stopColor={light} />
          <stop offset=".47" stopColor={mid} />
          <stop offset="1" stopColor={base} />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id}ink)`}>
        <path d={glass.clip} fill={`url(#${id}tint)`} opacity={preview ? 0.97 : 0.38} />
        <path d={glass.clip} stroke="#fff" strokeOpacity=".5" strokeWidth="5" fill="none" />
        <g
          transform={`translate(${x} ${y}) scale(${scale / glass.aspect} ${scale})`}
          stroke={ink}
          strokeWidth="2.2"
        >
          <Figure skin={skin} />
          <Star x={-27} y={-22} s={0.68} />
          <Star x={27} y={-14} s={0.48} />
        </g>
        {skin === "cherry" &&
          [0, 1].map((i) => (
            <path
              key={i}
              d={`M${glass.topL + i * 5} ${glass.rim + 2 + i * 4}h${w}`}
              stroke="white"
              strokeWidth="4"
              strokeDasharray="5 5"
            />
          ))}
      </g>
      <path d={`M${glass.topL} ${rim}h${w}`} stroke={line} strokeWidth="4" />
      <path d={`M${glass.topL} ${rim - 0.8}h${w}`} stroke={light} strokeWidth="1.5" />
      {/* Rim ornaments stay above the liquid so each design reads while pouring. */}
      {skin === "kraken" && (
        <g transform={`translate(${x} ${rim}) scale(${w / 84} ${h / 78})`}>
          {[-1, 1].map((i) => (
            <g key={i} transform={`scale(${i} 1)`} fill="none">
              <path
                d="M40 37Q53 12 34 3C18 -5 14 11 22 14Q31 16 28 8"
                stroke={ink}
                strokeWidth="9"
              />
              <path
                d="M40 37Q53 12 34 3C18 -5 14 11 22 14Q31 16 28 8"
                stroke="#ac73fe"
                strokeWidth="5.6"
              />
              <path
                d="M40 35Q53 12 34 3C18 -5 14 11 22 14Q31 16 28 8"
                stroke="#ffd2ee"
                strokeWidth="3"
                strokeDasharray=".2 6"
              />
            </g>
          ))}
        </g>
      )}
      {skin === "puffer" && (
        <g
          transform={`translate(${x} ${rim}) scale(${w / 84} ${h / 78})`}
          stroke="#753215"
          strokeWidth="2"
          fill="#ff9631"
        >
          {[-1, 1].map((i) => (
            <path
              key={i}
              transform={`scale(${i} 1)`}
              d="M35 25Q45 13 48 16L48 41Q39 42 35 36L44 29L36 32Z"
            />
          ))}
          <path d="M-18 2L-14 -6L-7 -3L0 -7L7 -3L15 -6L19 2Z" />
        </g>
      )}
      {skin === "lunar" && (
        <g transform={`translate(${x} ${rim}) scale(${w / 60} ${h / 40})`}>
          <path d="M-28 0Q-16 14 0 0Q16 14 28 0" fill="none" stroke="#ffd766" strokeWidth="1.5" />
          <Star x={-16} y={7} s={0.7} />
          <Star x={16} y={7} s={0.7} />
        </g>
      )}
      {skin === "frost" && (
        <path
          transform={`translate(${x} ${rim}) scale(${w / 64} ${h / 78})`}
          d="M-32 -2H32V6Q25 16 22 7Q18 2 14 6C10 22 6 13 5 8Q-2 3 -9 8Q-15 13 -18 7Q-21 3 -25 7Q-30 13 -32 7Z"
          fill="#efffff"
          stroke="#479acf"
          strokeWidth="1.5"
        />
      )}
      {skin === "lucky" &&
        [-1, 1].map((i) => (
          <g
            key={i}
            transform={`translate(${x + i * w * 0.32} ${rim}) scale(${w / 82} ${Math.min(1, h / 60)})`}
          >
            <path d="M-12 5L-1 -5Q0 -6 2 -5L12 5Z" stroke={ink} strokeWidth="2.3" fill="#fff6e1" />
            <path d="M-7 4L0 -2L7 4Z" fill="#ff7180" />
          </g>
        ))}
    </g>
  );
}

export function ShopGlass({ skin, shape }: { skin: GlassSkinId; shape?: GlassId | undefined }) {
  const glass = glassById(shape ?? sampleGlass(skin)),
    id = useId().replace(/:/g, "");
  const finish = finishes[skin as keyof typeof finishes];
  return (
    <svg
      className="pour-show-glass"
      data-skin={skin}
      data-shape={glass.id}
      viewBox="0 0 120 124"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id + "body"} x2=".35" y2="1">
          <stop stopColor="#fff" stopOpacity=".86" />
          <stop offset=".55" stopColor={finish?.[1] ?? "currentColor"} />
          <stop offset="1" stopColor={finish?.[2] ?? "currentColor"} stopOpacity=".42" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="112" rx={42 * glass.aspect} ry="5" fill="#000826" opacity=".42" />
      <g transform={`translate(${60 - 50 * glass.aspect} 14) scale(${glass.aspect} 1)`}>
        {glass.outline.map((d, i) => (
          <path
            key={i}
            d={d}
            strokeLinejoin="round"
            strokeLinecap="round"
            stroke={finish?.[0] ?? "currentColor"}
            strokeWidth="3.2"
            fill={d.endsWith("Z") ? `url(#${id}body)` : "none"}
          />
        ))}
        <GlassArt glass={glass} skin={skin} />
        <path
          d={`M${glass.topL + 4} ${glass.rim + 5}l${(glass.bottomL - glass.topL) * 0.19} ${(glass.floor - glass.rim) * 0.19}`}
          stroke="white"
          strokeWidth="3.7"
          opacity=".78"
          strokeLinecap="round"
        />
      </g>
      <Star x={98} y={19} />
      <Star x={18} y={85} s={0.6} />
      <Star x={105} y={31} s={0.52} />
    </svg>
  );
}
