import { useId } from "react";
import {
  type BartenderLook,
  type BartenderOutfit,
  eyeColorFor,
  skinColorFor,
} from "@/lib/bartender";
import { mixHex as mix } from "./bartenderHairCore";
const ink = "#070303",
  flip = "translate(120 0) scale(-1 1)";
function usePaint() {
  return "art" + useId().replace(/\W/g, "");
}
export function Gaze({ look: l }: { look: BartenderLook }) {
  const id = usePaint(),
    color = eyeColorFor(l),
    style = l.eyes;
  const woman = l.presentation === "female",
    lash = woman || style === "siren" || style === "lash";
  const [sx, sy, angle] = (
    {
      soft: [1, 1, 0],
      almond: [1.05, 0.86, 4],
      siren: [1.04, 0.79, 9],
      doe: [1.02, 1.11, -3],
      hooded: [1, 0.82, 0],
      bright: [1, 1.08, 0],
      happy: [1, 1, 0],
      content: [1, 0.66, 0],
      wink: [1, 1, 0],
      sleepy: [1, 0.54, 5],
      sharp: [1, 0.73, -10],
      wide: [1.06, 1.14, 0],
      side: [1, 1, 0],
      sparkle: [1, 1.05, 0],
      lash: [1, 0.95, 5],
      star: [1, 1, 0],
      cat: [1.08, 0.87, 12],
      gentle: [0.97, 0.9, -6],
    } as const
  )[style];
  const expression = l.expression;
  const openness =
    expression === "sleepy"
      ? 0.52
      : expression === "angry"
        ? 0.83
        : expression === "surprised"
          ? 1.12
          : expression === "serious"
            ? 0.9
            : expression === "shy"
              ? 0.93
              : 1;
  const size = 1 + ((l.eyeSize ?? 50) - 50) * 0.0028;
  const slim = style === "almond" || style === "siren" || style === "hooded";
  const y = 59;
  const sclera =
    "M-8.55 -.33C-8.44 -4.92 -4.99 -7.63 -.79 -7.39C3.53 -7.18 6.52 -3.94 6.28 .84C5.93 5.39 3.13 7.31 .2 7.13C-3.99 6.77 -8.07 4.46 -8.55 -.33Z";
  return (
    <g data-feature="eyes">
      <defs>
        <linearGradient id={id + "white"} x2="0" y2="1">
          <stop stopColor="#b69185" />
          <stop offset=".37" stopColor="#fffaf5" />
          <stop offset="1" stopColor="#fff9ef" />
        </linearGradient>
        <radialGradient id={id} cx=".48" cy=".66" r=".65">
          <stop stopColor={mix(color, "#572812", 0.32)} />
          <stop offset=".66" stopColor={mix(color, "#270f09", 0.43)} />
          <stop offset="1" stopColor={mix(color, "#100507", 0.58)} />
        </radialGradient>
      </defs>
      {[0, 1].map((i) => {
        const sign = i ? 1 : -1;
        const x = 60 + sign * (13 + ((l.eyeGap ?? 50) - 50) * 0.036);
        const eyeWidth = sx * size;
        const dx = style === "side" ? 2 : 0;
        const turn = angle + (expression === "sad" ? -7 : expression === "angry" ? 8 : 0);
        const sparkle = style === "sparkle" || style === "bright";
        const mirror = i ? "scale(-1 1)" : undefined;
        const rx = (woman ? 4.89 : 5.02) + (style === "doe" ? 0.38 : slim ? -0.4 : 0);
        const progress = sy * size * openness;
        const closed =
          style === "happy" ||
          (i === 1 && style === "wink") ||
          (expression === "laugh" && style === "soft");
        const liner = lash || style === "cat";
        return (
          <g
            key={i}
            transform={`translate(${x} ${y}) rotate(${turn * -sign}) scale(${eyeWidth} ${progress})`}
          >
            {closed ? (
              <g transform={mirror}>
                <path
                  d="M-6.9 1.9 C-3 -3.53 2.48 -3.82 6.37 1.8"
                  stroke={ink}
                  strokeWidth="2.34"
                  strokeLinecap="round"
                  fill="none"
                />
                {liner && (
                  <path
                    d="M-4.69 1.13Q-9.48 2.02 -10.23 -2.4 Q-8.21 -.55 -5.53 -1.67Z"
                    fill={ink}
                  />
                )}
              </g>
            ) : (
              <>
                <clipPath id={id + i}>
                  <path d={sclera} transform={mirror} />
                </clipPath>
                <path
                  d={sclera}
                  transform={mirror}
                  stroke="#ffcba1"
                  strokeWidth="1.18"
                  opacity=".27"
                />
                <path d={sclera} transform={mirror} fill={"url(#" + id + "white)"} />
                <g clipPath={"url(#" + id + i + ")"}>
                  <g transform={`translate(${dx + sign * 0.12} -.07) rotate(${sign * 9})`}>
                    <g transform={`scale(${rx / 5.2} 1)`}>
                      <path
                        d="M-5.27 -1.27C-5.02 -5.27 -2.44 -6.87 .45 -6.52C3.87 -6.11 5.36 -3.04 5.22 .77C5.14 4.28 3.41 6.66 .42 6.83C-3.24 6.99 -5.54 3.3 -5.27 -1.27Z"
                        fill={"url(#" + id + ")"}
                        stroke="#070203"
                        strokeWidth="1.39"
                      />
                      <path
                        d="M-3.12 -.85C-3.08 -3.59 -1.43 -4.22 .45 -3.96C2.3 -3.58 3.03 -.7 2.84 .93C2.21 4.92 -2.97 4.76 -3.12 -.85Z"
                        fill="#0e0606"
                      />
                      <path
                        d="M-4.25 1.83Q-2.76 6.69 .87 5.68 Q3.84 4.91 4.09 2.65Q2.3 5.25 .13 5.09Q-2.89 4.84 -4.25 1.83Z"
                        fill={mix(color, "#e18e60", 0.29)}
                        opacity=".26"
                      />
                    </g>
                  </g>
                  <g transform={`translate(${dx} 0)`}>
                    {style === "star" && (
                      <path d="M0 -4L1 -1L4 -1L2 1L3 4L0 2L-3 4L-2 1L-4 -1L-1 -1Z" fill="#ffe1a8" />
                    )}
                    {[0, 1].map((j) => {
                      const cx = j ? 2.1 : -1.68,
                        cy = j ? 2.45 : -2.01;
                      return (
                        <circle
                          key={j}
                          className="ba-eye-shine"
                          data-eye={i ? "right" : "left"}
                          data-eye-light={j ? "secondary" : "primary"}
                          data-light-x={x + (cx + dx) * eyeWidth}
                          data-light-y={y + cy * progress}
                          cx={cx}
                          cy={cy}
                          r={j ? (sparkle ? 0.95 : 0.36) : sparkle || style === "doe" ? 1.86 : 1.37}
                          fill={j ? "#fffbf3" : "#ffffff"}
                          opacity={j && !sparkle ? 0.57 : 1}
                        />
                      );
                    })}
                    {sparkle && (
                      <path
                        d="M2.62 -4.5L3.27 -2.92L4.85 -2.31L3.29 -1.74L2.62 -.24L2.02 -1.84L.47 -2.34L2 -2.93Z"
                        fill="white"
                      />
                    )}
                  </g>
                </g>
                <g transform={mirror} fill={ink}>
                  <path
                    d="M-8.6 -4.8C-5.68 -10.51 3.65 -11.05 6.43 -4.12C2.97 -9.91 -4.83 -9.33 -8.6 -4.8Z"
                    fill="#7c3219"
                    opacity=".21"
                  />
                  <path d="M-8.41 1.35 C-10.12 -3.36 -6.52 -8.73 -1.12 -8.6 C3.61 -8.61 6.73 -4.58 6.29 .44Q6.24 1.1 6.13 .68 C5.1 -4.61 1.14 -6.91 -1.26 -6.69 C-5.75 -6.46 -8.52 -2.55 -8.41 1.35Z" />
                  {!liner && <path d="M-8.25 .1Q-8.73 -2.39 -10.09 -3.7 Q-8.21 -3.04 -6.7 -5.4Z" />}
                  {liner && (
                    <path d="M-8.43 1.63Q-10.44 -1.03 -12.67 -2.75 Q-11.44 -3.16 -10.32 -3.48 Q-11.75 -4.38 -11.61 -5.91Q-10.22 -4.35 -8.86 -4.61 Q-9.69 -5.55 -9.41 -6.65Q-8.36 -5.31 -7.59 -5.86 Q-8.14 -6.63 -7.55 -7.41 Q-7.11 -6.19 -5.22 -7.59 Q-8.93 -4.42 -8.43 1.4Z" />
                  )}
                  {style === "lash" && (
                    <path d="M-7 -.5 Q-11.25 -2.44 -12.16 -5 Q-9.56 -3.9 -6.8 -5 Q-7.65 -8 -6.95 -9 Q-5.46 -6.13 -1 -7.23Z" />
                  )}
                  {style === "siren" && (
                    <path d="M-12.4 -7.91 Q-8.75 -5.4 -3.3 -7.25 L-7.69 -.53Z" />
                  )}
                  {style === "hooded" && (
                    <path
                      d="M-7.9 -5.7 Q-.74 -13.7 7.5 -5.21 Q-.66 -10.9 -7.9 -5.7Z"
                      fill="#6a331b"
                    />
                  )}
                </g>
              </>
            )}
          </g>
        );
      })}
    </g>
  );
}

export function Lips({ look: l }: { look: BartenderLook }) {
  const e = l.expression;
  const broad = e === "laugh" || e === "grin" || e === "playful";
  const inkLip = l.lips ? ["", "#93353d", "#cd5f55", "#8b3c28", "#943856"][l.lips] : ink;
  const dy = ((l.height ?? 50) - 50) * 0.028;
  const whiskers =
    l.presentation === "male" &&
    !["none", "stubble", "mutton-chops", "sideburns", "soul-patch"].includes(l.facialHair);
  const width = (e === "shy" ? 0.75 : e === "serious" ? 0.84 : 1) * (whiskers ? 0.803 : 1);
  const y =
    (broad ? 74.65 : e === "sad" || e === "angry" ? 79 : whiskers ? 76.05 : 78.31) +
    dy +
    (whiskers && !broad ? 0.52 : 0);
  const end = e === "laugh" ? 9 : 8;
  const curve = {
    angry: -4.6,
    sad: -6.2,
    smirk: 4.3,
    shy: 5.2,
    sleepy: 2,
    serious: 0,
    smile: whiskers ? 4.65 : 6.61,
    playful: 3,
    laugh: 3,
    grin: 3,
    surprised: 0,
  }[e];
  return (
    <g
      data-feature="mouth"
      transform={`translate(${whiskers ? 60 : 60.52} ${y}) rotate(${e === "smirk" ? -12 : 0}) scale(${width} 1)`}
      stroke={inkLip}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {e === "surprised" ? (
        <>
          <ellipse rx="3.45" ry="4.28" cy=".77" fill="#5a1e18" strokeWidth="1.68" />
          <path d="M-2 3Q0 .86 2 3Q0 5 -2 3" fill="#f48874" stroke="none" />
        </>
      ) : broad ? (
        <>
          <path
            d={`M${-end} 0 Q0 3 ${end} 0 C${end - 1} ${e === "laugh" ? 11.3 : 8.55} ${1 - end} ${e === "laugh" ? 11.3 : 8.55} ${-end} 0Z`}
            fill="#571f1c"
            strokeWidth="1.85"
          />
          <path
            d={`M${1 - end} 1 Q0 3.2 ${end - 1} 1 Q.5 ${e === "grin" ? 11 : 6} ${1 - end} 1Z`}
            fill="#fffaf1"
            stroke="none"
          />
          {e === "playful" && (
            <g stroke="#3a0f0c" strokeWidth="1.07">
              <path
                d="M-.9 4Q1.45 2.13 5.47 3.1L4.85 6.68 C4.24 10.8 -1.37 9.66 -.94 6.1Z"
                fill="#fb8677"
              />
              <path d="M2.38 3.61L2.22 5.47" stroke="#bd4d46" strokeWidth=".7" />
            </g>
          )}
          {e === "laugh" && (
            <path d="M-4.24 6Q0 3.1 4.24 6Q0 9.2 -4.24 6" stroke="none" fill="#f57e68" />
          )}
        </>
      ) : (
        <path
          d={`M-8.24 0 C-4.06 ${curve * 0.64} 3.81 ${curve * 0.71} 8.32 ${e === "smirk" ? -0.6 : -0.32}`}
          fill="none"
          strokeWidth={whiskers ? 1.82 : l.lips ? 2.89 : 2.59}
        />
      )}
    </g>
  );
}
// A short collar and high knot keep the uniform legible inside a small
// circular crop. The jacket and vest use the same neckline as casual tops.
export function Tailored({ look, outfit: o }: { look: BartenderLook; outfit: BartenderOutfit }) {
  const id = usePaint();
  const skin = skinColorFor(look);
  const block = o.kind,
    vest = block === "vest",
    formal = vest || block === "tuxedo",
    apron = block === "apron",
    denim = block === "denim",
    hood = block === "hoodie";
  const fill = apron ? o.inner : o.main;
  const tie = vest ? "#1c1515" : o.trim;
  const dark = mix(o.main, ink, 0.69);
  const bottom = `url(#${id}cloth)`;
  const front = `url(#${id}panel)`;
  const neck = "M51.65 80L51.12 101Q51.5 109 60 109Q68.5 109.5 69.12 101L68.74 80Z";
  return (
    <g
      stroke={ink}
      strokeWidth="1.98"
      strokeLinejoin="round"
      strokeLinecap="round"
      data-uniform={block}
    >
      <defs>
        {(
          [
            ["cloth", fill],
            ["panel", o.main],
            ["bow", tie],
          ] as const
        ).map(([key, tint]) => (
          <linearGradient key={key} id={id + key} x1="0" y1="0" x2=".09" y2="1">
            <stop stopColor={mix(tint, "#ffe2d1", 0.058)} />
            <stop offset=".39" stopColor={tint} />
            <stop offset="1" stopColor={mix(tint, ink, key === "cloth" ? 0.11 : 0.26)} />
          </linearGradient>
        ))}
      </defs>
      <path
        d="M16.6 152 C16 133 16 114 26.7 107.1C32 103.6 44 100.26 50 97H70C76 100.26 88 103.6 93.3 107.1C104 114 104 133 103.4 152Z"
        fill={bottom}
      />
      <path d={neck} fill={skin} />
      <path
        d="M52.57 82V93.4Q61 94.9 67.67 93.2V82"
        stroke="none"
        fill={mix(skin, "#802408", 0.28)}
      />
      {[false, true].map((side) => (
        <g key={String(side)} transform={side ? flip : undefined}>
          <path
            d="M19 142 Q24 128 25 132 L29 139L33 130 L32 144 L41 151 H19Z"
            fill={mix(fill, ink, 0.31)}
            stroke="none"
          />
          <path d="M21.2 114.1 Q31 120 35 132" strokeWidth="1.75" fill="none" />
          <path
            d="M23 112.6Q24 108.5 42 103 Q29 109 28.3 115.5Z"
            fill="#ffefdd"
            opacity=".06"
            stroke="none"
          />
        </g>
      ))}
      {formal ? (
        <g stroke="#100707" strokeWidth="1.74">
          <path
            d="M47 102L50.85 99.28Q52 103.2 55.5 107.89Q60 107.05 64.88 107.89L69.52 99.16L73 101L68 146H52Z"
            fill={o.inner}
          />
          <path
            d="M55.6 108.18Q60 107 64.42 108.18L63.65 111H56.35Z"
            fill={mix(skin, ink, 0.6)}
            strokeWidth="1.23"
          />
          <path d="M59 112L59 141" stroke={mix(o.inner, ink, 0.036)} strokeWidth="1.34" />
          {[false, true].map((side) => (
            <g key={String(side)} transform={side ? flip : undefined}>
              {vest ? (
                <>
                  <path
                    d="M49.9 98L37.2 114.33L40.42 115.46L37.7 115.4L54.5 148L50.85 110Z"
                    fill={front}
                  />
                  <path
                    d="M37.2 114L47.5 100.7L44 107.4L40.1 114.8Z"
                    stroke="none"
                    fill={mix(o.main, "#fff4e1", 0.075)}
                  />
                  <path
                    d="M48.3 104Q51.4 119 52 132"
                    stroke={dark}
                    fill="none"
                    strokeWidth="1.14"
                  />
                </>
              ) : (
                <>
                  <path
                    d="M48.9 98.5L37.1 112.3L41 114.7L37.5 115.7L55.1 145L50.7 106Z"
                    fill={front}
                  />
                  <path
                    d="M38.6 107.2L47.9 98.4L46.7 102.6L41.1 109.43Z"
                    fill="#fff"
                    opacity=".07"
                    stroke="none"
                  />
                </>
              )}
              <path
                d="M49.79 99.05Q53.1 103.79 57.28 109.4L55.85 113.44L47.57 112.12L45.28 107.74Z"
                fill={o.inner}
                strokeWidth="1.8"
              />
              <path
                d="M46.24 107.4Q49.42 110.35 55.64 111.7L55.45 112.6L48.2 110.88Z"
                stroke="none"
                fill={mix(o.inner, ink, 0.12)}
              />
              <path
                d="M58.25 112.64 C52 112.2 48.37 109.43 49.39 115.63 C49.69 122.24 51 119.5 58.31 118.15Z"
                fill={`url(#${id}bow)`}
                strokeWidth="1.72"
              />
              <path
                d="M51.6 112.63L57.2 115.1L51 113.99Z"
                fill="#fff2e1"
                stroke="none"
                opacity=".08"
              />
              <path d="M53.1 117.88L57.85 115.34L57.4 116.72Z" fill={ink} stroke="none" />
            </g>
          ))}
          <rect
            x="56"
            y="110.15"
            width="8"
            height="9.2"
            rx="3"
            fill={`url(#${id}bow)`}
            strokeWidth="1.78"
          />
          <path
            d="M57.35 112.7Q58.12 110.57 62.63 112.13Q59.2 111.95 57.35 112.7"
            stroke="none"
            fill="#fff"
            opacity=".21"
          />
          {[125.67, 132.2, 138.65].map((cy) => (
            <g key={cy}>
              <circle cx="60" cy={cy} r="1.81" fill="#150e0c" strokeWidth=".91" />
              <circle
                cx="59.45"
                cy={cy - 0.66}
                r=".48"
                fill="#aa8a7b"
                opacity=".39"
                stroke="none"
              />
            </g>
          ))}
        </g>
      ) : (
        <>
          <path
            d="M49.8 96.7C49.8 109.9 70.2 109.9 70.2 96.7 L72 98 C72 113 48 113 48 98Z"
            fill={denim ? o.inner : o.trim}
            strokeWidth="1.36"
          />
          {apron && <path d="M38 112H82L87 150H33Z" fill={front} />}
          {denim && <path d="M48 99 Q60 109.8 72 99L68 145H52Z" fill={o.inner} />}
          {[false, true].map((side) => (
            <g key={String(side)} transform={side ? flip : undefined}>
              {apron && (
                <>
                  <path d="M45 99L41.4 114H36L39.8 101Z" fill={o.main} strokeWidth="1.1" />
                  <circle cx="40" cy="114" r="1.28" fill={o.accentColor} strokeWidth=".55" />
                  <path
                    d="M43.6 124.2H60V139L44 135Z"
                    stroke={o.trim}
                    fill={dark}
                    strokeWidth=".57"
                  />
                </>
              )}
              {hood && (
                <>
                  <path d="M60 108Q46 103 51 94 Q31 92 32 104 Q34 111 60 111Z" fill={front} />
                  <path d="M59 108Q37 100 50 95Q45 101 59 108" fill={o.trim} stroke="none" />
                  <path d="M53 109Q50 120 52 126" stroke={o.inner} strokeWidth="2.6" fill="none" />
                  <path d="M53 109Q50 120 52 126" stroke="white" strokeWidth="1.1" fill="none" />
                </>
              )}
              {denim && (
                <>
                  <path
                    d="M51 94L40 99L35 110L44 108L51 120Q52 111 51 94"
                    fill={front}
                    strokeWidth="1.55"
                  />
                  <path
                    d="M39 109L47 121L49 142M30 119H43L37 124Z"
                    stroke={o.trim}
                    strokeWidth=".84"
                    fill="none"
                  />
                  <circle cx="37.5" cy="121" r=".86" fill={o.accentColor} stroke="none" />
                </>
              )}
            </g>
          ))}
          {block === "tee" && (
            <path d="M73 112H85V119L79 122L73 119Z" fill={o.trim} strokeWidth=".81" />
          )}
        </>
      )}
    </g>
  );
}
