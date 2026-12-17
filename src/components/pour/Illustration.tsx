import { useId } from "react";
import {
  type BartenderLook,
  type BartenderOutfit,
  eyeColorFor,
  skinColorFor,
} from "@/lib/bartender";
import { mixHex as mix } from "./bartenderHairCore";
const ink = "#0d0808",
  flip = "translate(120 0) scale(-1 1)";
function usePaint() {
  return "art" + useId().replace(/\W/g, "");
}
export function Gaze({ look: l }: { look: BartenderLook }) {
  const id = usePaint(),
    color = eyeColorFor(l),
    style = l.eyes;
  const lash = l.presentation === "female" || style === "lash" || style === "siren";
  const [sx, sy, angle] = (
    {
      soft: [0.965, 0.969, 1],
      almond: [1.04, 0.91, 4],
      siren: [1.03, 0.84, 10],
      doe: [0.99, 1.1, -3],
      hooded: [1, 0.82, 0],
      bright: [1, 1.08, 0],
      happy: [1, 1, 0],
      content: [1, 0.66, 0],
      wink: [1, 1, 0],
      sleepy: [1, 0.5, 5],
      sharp: [1, 0.74, -12],
      wide: [1.08, 1.14, 0],
      side: [1, 1, 0],
      sparkle: [1, 1.05, 0],
      lash: [1, 0.97, 4],
      star: [1, 1, 0],
      cat: [1.08, 0.87, 12],
      gentle: [0.97, 0.89, -7],
    } as const
  )[style];
  const slim = style === "almond" || style === "siren" || style === "hooded";
  const size = 1 + ((l.eyeSize ?? 50) - 50) * 0.0028;
  return (
    <>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="#080609" />
          <stop offset=".44" stopColor={mix(color, ink, 0.55)} />
          <stop offset=".86" stopColor={mix(color, "#ffc98c", 0.35)} />
          <stop offset="1" stopColor={color} />
        </linearGradient>
        <linearGradient id={id + "white"} x2="0" y2="1">
          <stop stopColor="#938187" />
          <stop offset=".53" stopColor="#fffbf5" />
        </linearGradient>
      </defs>
      {[0, 1].map((i) => {
        const sign = i ? 1 : -1,
          x = 60 + sign * (13 + ((l.eyeGap ?? 50) - 50) * 0.036),
          dx = style === "side" ? 2 : 0;
        const star = style === "star",
          sparkle = style === "sparkle" || style === "bright";
        return (
          <g
            key={i}
            transform={`translate(${x} 59) rotate(${angle * -sign}) scale(${sx * size} ${sy * size})`}
          >
            {style === "happy" || (i === 1 && style === "wink") ? (
              <path d="M-7 1 Q0 -9 7 1 Q0 -5 -7 1" fill={ink} stroke={ink} strokeWidth=".7" />
            ) : (
              <>
                <path
                  fill={"url(#" + id + "white)"}
                  d={
                    slim
                      ? "M-8 1 C-5 -7 3 -8 7.5 1 Q1 9.45 -8 1"
                      : style === "doe"
                        ? "M-7.5 2 C-9 -9 7 -10 7 2 Q3 9 -7.5 2"
                        : "M-7.35 2.4 C-9 -9 7.6 -9 7 2 Q6 6 1 5.7 Q-5 6.3 -7.35 2.4"
                  }
                />
                <g transform={`translate(${dx} .25)`}>
                  <ellipse
                    rx={slim ? 4.45 : style === "doe" ? 5.55 : 4.96}
                    ry={slim ? 4.65 : 5.31}
                    fill={"url(#" + id + ")"}
                    stroke={ink}
                    strokeWidth=".85"
                  />
                  <path
                    fill={mix(color, "#ffc78b", 0.4)}
                    opacity=".5"
                    d="M-4.5 .4 Q-1 7 4.5 .4 Q2.5 5 .2 4.9 Q-3.8 5 -4.5 .4"
                  />
                  <ellipse cy="-.47" rx="3.04" ry="3.43" fill="#090608" />
                  {star && (
                    <path d="M0 -4L1 -1L4 -1L2 1L3 4L0 2L-3 4L-2 1L-4 -1L-1 -1Z" fill="#ffe1a8" />
                  )}
                  <ellipse cy="-3.1" rx="4.5" ry="1.9" opacity=".055" fill="#c3cbeb" />
                  {[0, 1].map((j) => (
                    <circle
                      key={j}
                      className="ba-eye-shine"
                      data-eye={i ? "right" : "left"}
                      data-eye-light={j ? "secondary" : "primary"}
                      data-light-x={x + dx + (j ? 2.6 : -2.4)}
                      data-light-y={j ? 62 : 56}
                      cx={j ? 2.6 : -2.4}
                      cy={j ? 2.9 : -2.65}
                      r={
                        j
                          ? sparkle || style === "doe"
                            ? 0.96
                            : 0.37
                          : sparkle || style === "doe"
                            ? 2
                            : 1.59
                      }
                      fill={j ? "#eca864" : "white"}
                    />
                  ))}
                  {sparkle && (
                    <path d="M3 -4l.5 1.4L5 -2l-1.5.4L3 0l-.5-1.6L1 -2l1.5-.6Z" fill="white" />
                  )}
                </g>
                <g transform={i ? "scale(-1 1)" : undefined}>
                  <path
                    fill={ink}
                    d={
                      slim
                        ? "M-7 2 C-11 -4 -2 -10 4 -5 Q7 -3 7.7 1 Q4 -3.6 0 -4 Q-5 -4 -7 2"
                        : "M-5.8 4.6 C-10.4 1 -10.6 -6 -3 -7.5 Q4 -9 7.2 .6 C4 -5.5 -2 -7 -5.3 -3.8 Q-9.3 -.4 -5.8 4.6"
                    }
                  />
                  <path d="M-7 -6 C-3 -12.95 5 -9.6 6.5 -4 C3 -9.1 -3 -9.3 -7 -6" fill="#32160e" />
                  {style === "hooded" && <path d="M-9 -4Q0 -11 8 1Q0 -8 -9 -2" fill="#592b1c" />}
                  {style === "siren" && <path d="M-14 -7Q-8 -3 -4 -5L-8 1Z" fill={ink} />}
                  {lash && (
                    <path
                      fill={ink}
                      d="M-6.8 1 Q-10 -2 -11.8 -5.3 Q-9 -4 -8 -5 Q-10 -6 -10 -8 Q-7.8 -5 -5.8 -6.5 Q-7 -7 -7 -9 Q-5 -7 -3 -7 L-6 -3Z M-7 2L-8 1L-7 4Z"
                    />
                  )}
                  <path
                    d="M-7 4 Q0 6.15 5 4.5 Q1 7.5 -6.5 5 L-7.5 5Z M-5.9 4.7L-6.4 6.3L-5 5 M-4 5L-4.3 6.6L-3 5"
                    fill="#43170f"
                  />
                </g>
              </>
            )}
          </g>
        );
      })}
    </>
  );
}
export function Lips({ look: l }: { look: BartenderLook }) {
  const id = usePaint(),
    lip = ["#c66349", "#983645", "#d87c71", "#854438", "#9e5065"][l.lips ?? 0]!;
  const e = l.expression,
    laughing = e === "laugh",
    open = laughing || e === "grin" || e === "angry" || e === "playful";
  const curve = {
    smile: 4.1,
    grin: 2,
    laugh: 2,
    playful: 2,
    serious: -0.8,
    sad: -4,
    sleepy: 1,
    shy: 2.6,
    smirk: 3,
    angry: -2,
    surprised: 0,
  }[e];
  const width = e === "shy" ? 0.74 : e === "serious" ? 0.85 : laughing ? 1.15 : 1;
  return (
    <g
      transform={`translate(60 ${e === "sad" ? 77 : 74}) rotate(${e === "smirk" ? -10 : 0}) scale(${width} 1)`}
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={mix(lip, ink, 0.36)} />
          <stop offset=".7" stopColor={lip} />
          <stop offset="1" stopColor={mix(lip, "#ffe2b6", 0.42)} />
        </linearGradient>
      </defs>
      {e === "surprised" ? (
        <>
          <ellipse cy="1" rx="3.6" ry="4.2" fill="#521925" stroke={ink} />
          <ellipse cy="3" rx="2" ry=".85" fill="#ed9386" />
        </>
      ) : (
        <>
          {(l.presentation === "female" || l.lips !== undefined) && (
            <path
              fill={"url(#" + id + ")"}
              d={`M-8 0 Q-5 ${curve * 0.27} -1.4 ${curve * 0.42 - 1.9} L0 ${curve * 0.42 - 1.4} L1.4 ${curve * 0.42 - 1.9} Q5 ${curve * 0.27} 8 0 Q0 ${curve + 7.3} -8 0`}
            />
          )}
          {open && (
            <>
              <path
                d={`M-8 0Q0 ${curve} 8 0Q0 ${laughing ? 16 : 11} -8 0`}
                stroke={ink}
                strokeWidth=".8"
                fill="#5a1820"
              />
              <path
                d={`M-7 .35Q0 ${curve + 0.15} 7 .35Q0 ${e === "angry" ? 5 : 5.6} -7 .35`}
                fill="#fff7e8"
              />
              {laughing && <path d="M-4 6Q0 3 4 6Q0 9 -4 6" fill="#f38c81" />}
              {e === "playful" && (
                <g strokeLinejoin="round" strokeLinecap="round">
                  <path
                    d="M-.25 3.9 Q1.9 2.35 5.12 2.72 L4.65 5.97 C4.05 9.3 -.83 8.6 -.5 5.38 Z"
                    fill="#f78b87"
                    stroke="#260e12"
                    strokeWidth=".8"
                  />
                  <path d="M.12 4.04 Q2 2.83 4.66 3.06 L4.51 4.05 Q2.15 3.7 .04 4.95Z" fill="#d45664" />
                  <path d="M2.6 3.34 Q2.13 4.17 2.12 5.11" fill="none" stroke="#9f3446" strokeWidth=".41" />
                </g>
              )}
            </>
          )}
          <path
            d={`M-8 0Q0 ${curve} 8 0 M-8.3 .2l.9-.8 M8.3 .2l-.9-.8`}
            stroke={ink}
            strokeWidth=".88"
            strokeLinecap="round"
            fill="none"
          />
          {!open && <path d={`M-3 ${curve * 0.5 + 3.45}q3 1.5 6 0q-3 2.4 -6 0`} fill="#8a3826" />}
        </>
      )}
    </g>
  );
}

export function Tailored({ look, outfit: o }: { look: BartenderLook; outfit: BartenderOutfit }) {
  const id = usePaint(),
    skin = skinColorFor(look),
    tux = o.kind === "tuxedo",
    vest = o.kind === "vest",
    formal = tux || vest,
    apron = o.kind === "apron",
    denim = o.kind === "denim",
    hood = o.kind === "hoodie";
  const fabric = vest || apron ? o.inner : o.id === "tuxedo" ? "#242326" : o.main,
    trim = o.id === "tuxedo" ? "#121115" : o.trim;
  return (
    <g stroke={ink} strokeWidth="1.06" strokeLinejoin="round">
      <defs>
        {[fabric, o.inner, trim, o.main].map((c, i) => (
          <linearGradient key={i} id={id + i} x2=".12" y2="1">
            <stop stopColor={mix(c, "#ffffff", 0.17)} />
            <stop offset=".32" stopColor={c} />
            <stop offset=".77" stopColor={mix(c, ink, 0.11)} />
            <stop offset="1" stopColor={mix(c, ink, 0.43)} />
          </linearGradient>
        ))}
      </defs>
      <path
        fill={"url(#" + id + "0)"}
        d="M15 158 Q16 115 26 107 C31 103 43 101 51 94 H69 C77 101 89 103 94 107 Q104 115 105 158Z"
      />
      <path
        stroke="none"
        fill="#020204"
        opacity=".32"
        d="M18 158L19 135Q24 143 29 132L27 128Q35 150 60 144Q83 150 92 128L91 126Q96 142 102 129L105 158Z"
      />
      <path fill={skin} stroke="none" d="M52.4 87V97Q60 106 67.6 97V87" />
      {formal && (
        <>
          <path fill={"url(#" + id + "1)"} d="M46 100 L51 94 L60 102 L69 94 L74 100 L60 155Z" />
          <path d="M57 109L57 143 M62 109L62 143" stroke="#a49c9a" strokeWidth=".25" />
          {[117, 130.5, 143].map((y) => (
            <g key={y}>
              <circle cx="60" cy={y} r="1.15" />
              <circle cx="59.7" cy={y - 0.4} r=".35" fill="#878185" stroke="none" />
            </g>
          ))}
        </>
      )}
      {denim && <path fill={o.inner} d="M46 99 Q60 116 74 99 L68 158 H52Z" />}
      {apron && <path d="M42 114H78L85 158H35Z" fill={"url(#" + id + "3)"} />}
      {[0, 1].map((i) => (
        <g key={i} transform={i ? flip : undefined}>
          <path
            fill={ink}
            stroke="none"
            opacity=".7"
            d="M29 158Q31 139 27 123L31 132L30 127Q33 145 29 158 M21 133L29 139L28 141Z"
          />
          <path
            stroke="none"
            fill="#fff"
            opacity=".1"
            d="M22 122 Q24 108 40 105 Q30 109 28 115L27 111Z"
          />
          {vest && (
            <path
              fill={"url(#" + id + "3)"}
              d="M38 102 Q45 100 48 97 L60 139 V158 H29 Q31 133 35 124Z"
            />
          )}
          {tux && (
            <>
              <path fill={"url(#" + id + "2)"} d="M48 94 L36 111 L43 114 L36 118 L60 156Z" />
              <path fill={fabric} stroke="none" d="M48 97 L38 110 L45 114 L38 118 L58 150Z" />
              <path
                fill="#fff"
                stroke="none"
                opacity=".06"
                d="M48 98L40 108L44 107L47 106L56 137Z"
              />
            </>
          )}
          {formal && (
            <>
              <path fill={o.inner} d="M47 107L48 96L51 91Q51 96 59.5 101L58.4 104L56 105Z" />
              <path fill={trim} d="M59 105 C47 99 46 100 48 112 Q49 117 59 109Z" />
              <path
                fill="#fff"
                opacity=".12"
                stroke="none"
                d="M49 104 Q48 100 57 105 L52 105 L54 106 L49 106Z M48 111 Q50 114 56 109 Q50 112 48 111"
              />
              <path fill={ink} stroke="none" d="M49 111L58 107L56 110Z" />
            </>
          )}
          {denim && (
            <>
              <path fill={o.trim} d="M49 94 L39 101 L43 115 L49 109 L54 114 L54 158 L57 158Z" />
              <path d="M31 120H48V136L40 139L31 136Z" fill={fabric} />
              <path
                d="M31 121L40 126L48 121 M51 102L56 158"
                stroke="#ffdea7"
                strokeDasharray="1 .9"
                fill="none"
                strokeWidth=".65"
              />
              <circle cx="40" cy="124" r=".85" fill="#ffe49a" strokeWidth=".4" />
            </>
          )}
          {hood && (
            <>
              <path
                fill={"url(#" + id + "2)"}
                d="M51 92 C33 84 30 101 34 106 Q48 118 61 111 L51 97Z"
              />
              <path d="M33 104Q47 104 59 113" stroke={o.main} strokeWidth="3" fill="none" />
              <path d="M53 112L52 129" stroke="#fff9e9" strokeWidth="1.2" />
              <circle cx="53" cy="112" r="1.2" fill="#ccc" />
            </>
          )}
          {apron && (
            <>
              <path d="M43 115L46 97L50 95L48 116Z" fill={o.main} />
              <circle cx="45" cy="116" r="1.3" fill="#ecc591" strokeWidth=".6" />
            </>
          )}
        </g>
      ))}
      {formal && (
        <>
          <path
            fill={o.inner}
            d="M56.8 104L58.2 101.3L60 103L61.8 101.3L63.2 104L60 109Z"
            strokeWidth=".7"
          />
          <rect x="57" y="103.5" width="6" height="7" rx="2.4" fill={trim} />
          <ellipse cx="58.7" cy="105" rx="1" ry=".4" stroke="none" fill="#4b4a49" />
          <path d="M58 105Q60 103 62 105" fill="#777" stroke="none" />
        </>
      )}
      {hood && (
        <path d="M44 135 H76 Q76 144 85 149 L84 155 H36 L35 149 Q44 144 44 135Z" fill={o.inner} />
      )}
      {apron && (
        <path
          d="M46 132H74V147L60 150L46 147Z"
          fill="none"
          stroke={o.trim}
          strokeDasharray="1 1"
          strokeWidth=".55"
        />
      )}
      {(apron || o.kind === "tee") && (
        <path d="M48 96C49 114 71 114 72 96L69 95Q60 113 51 95Z" fill={o.trim} />
      )}
    </g>
  );
}
