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
export function Gaze({ look: l, turned = false }: { look: BartenderLook; turned?: boolean }) {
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
  const y = woman ? 60 : 56.6;
  const sclera = woman
    ? "M-7.4 -.6 C-7.3 -6.6 5.8 -8.8 7.5 .8Q6.9 6.7 1.4 6.7Q-6 7.4 -7.4 -.6Z"
    : "M-7.3 -.8 C-4.8 -6.4 4.8 -6.4 7.1 .3C6.2 5.7 1 5.7 -2.7 4.6Q-6.3 3.3 -7.3 -.8Z";
  return (
    <>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="#060407" />
          <stop offset=".45" stopColor={mix(color, ink, 0.72)} />
          <stop offset=".76" stopColor={color} />
          <stop offset="1" stopColor={mix(color, "#ffb676", 0.48)} />
        </linearGradient>
        <linearGradient id={id + "white"} x2="0" y2="1">
          <stop stopColor="#69525a" />
          <stop offset=".49" stopColor="#fff5ee" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
      </defs>
      {[0, 1].map((i) => {
        const sign = i ? 1 : -1,
          x =
            (turned ? 66.65 : 60) +
            sign * ((turned ? 10.78 : 13) + ((l.eyeGap ?? 50) - 50) * (turned ? 0.017 : 0.036)),
          eyeWidth = sx * size * (turned ? (i ? 0.707 : 0.963) : 1),
          dx = style === "side" ? 2 : 0;
        const turn = angle + (expression === "sad" ? -7 : expression === "angry" ? 8 : 0);
        const sparkle = style === "sparkle" || style === "bright",
          mirror = i ? "scale(-1 1)" : undefined;
        const rx = (woman ? 5.28 : 4.61) + (style === "doe" ? 0.5 : slim ? -0.31 : 0);
        const ry = woman ? 6.1 : 5.51;
        const progress = sy * size * openness;
        const closed =
          style === "happy" ||
          (i === 1 && style === "wink") ||
          (expression === "laugh" && style === "soft");
        return (
          <g
            key={i}
            transform={`translate(${x} ${y}) rotate(${turn * -sign}) scale(${eyeWidth} ${progress})`}
          >
            {closed ? (
              <g transform={mirror}>
                <path d="M-8 1.5Q-2 -8 7 1.6Q1 -2.6 -5 1L-7 2.6L-7.1 .8Z" fill={ink} />
                {lash && <path d="M-6 1Q-9 .6 -10 -2Q-7 -.4 -5 -1" fill={ink} />}
              </g>
            ) : (
              <>
                <clipPath id={id + i}>
                  <path d={sclera} transform={mirror} />
                </clipPath>
                <path d={sclera} transform={mirror} fill={"url(#" + id + "white)"} />
                <g clipPath={"url(#" + id + i + ")"}>
                  <g transform={`translate(${dx} ${woman ? 0.33 : 0.04})`}>
                    <ellipse
                      rx={rx}
                      ry={ry}
                      fill={"url(#" + id + ")"}
                      stroke="#100605"
                      strokeWidth=".87"
                    />
                    <ellipse rx={rx * 0.72} ry={ry * 0.77} cy="-.49" fill="#090606" />
                    <path
                      fill={mix(color, "#ffb27f", 0.54)}
                      opacity=".62"
                      d={
                        woman
                          ? "M-4.8 2Q.2 7 4.9 1.9Q3.9 5.9 .5 5.9Q-3.2 5.9 -4.8 2"
                          : "M-4 2Q0 5.8 4 1.8Q2.8 5 0 4.7Q-2.6 4.6 -4 2"
                      }
                    />
                    <path
                      d="M-4.1 .8Q-4 2.1 -3.3 2.55M3.9 .5L3.6 1.5"
                      stroke={mix(color, "#ffdeaa", 0.72)}
                      opacity=".55"
                      strokeLinecap="round"
                      strokeWidth=".34"
                      fill="none"
                    />
                    {style === "star" && (
                      <path d="M0 -4L1 -1L4 -1L2 1L3 4L0 2L-3 4L-2 1L-4 -1L-1 -1Z" fill="#ffe1a8" />
                    )}
                    {[0, 1].map((j) => {
                      const cx = j ? 2.55 : -1.91,
                        cy = j ? 2.64 : -1.9;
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
                          r={
                            j
                              ? sparkle || style === "doe"
                                ? 0.91
                                : 0.42
                              : sparkle || style === "doe"
                                ? 1.88
                                : woman
                                  ? 1.4
                                  : 1.22
                          }
                          fill={j ? "#f5cfaa" : "white"}
                        />
                      );
                    })}
                    {sparkle && (
                      <path d="M3 -4l.5 1.4L5 -2l-1.5.4L3 0l-.5-1.6L1 -2l1.5-.6Z" fill="white" />
                    )}
                  </g>
                </g>
                <g transform={mirror}>
                  <path
                    d={
                      woman
                        ? "M-7.2 2.4 Q-7.8 -.6 -10.6 -4.2 Q-8.6 -3.4 -8.1 -3.8 Q-9.5 -5 -9.4 -6.9 Q-7 -5.2 -5.4 -6.5 C-1.5 -8.6 6.5 -7.9 7.68 .4 Q4 -6.2 -.9 -4.97 Q-6.8 -4.65 -6.7 1.4L-6.25 3.15Z"
                        : "M-7.4 .5L-9.1 -1.12 Q-7.8 -1.6 -6.6 -3.25 C-3.35 -6.94 4.45 -6.47 7.1 -.4L7.34 .86Q4.8 -3.65 .5 -3.58Q-4.33 -3.73 -6.7 .42L-6.4 2.1Z"
                    }
                    fill="#0b0706"
                  />
                  <path
                    d={
                      woman
                        ? "M-6.7 -6.3 Q.3 -12.1 6.3 -4.4 Q.2 -10.3 -6.7 -6.3"
                        : "M-5 -4.67Q-.5 -8.9 5.8 -3.7Q.7 -7.55 -5 -4.67"
                    }
                    fill="#592711"
                  />
                  <path
                    d={
                      woman
                        ? "M-6.8 2.2Q-4 7.1 .5 6.45Q5 6.1 6.9 3.6Q4.7 7.3 -.4 6.97L-5.4 6L-6.7 6.7L-6 5L-7.8 5.6L-6.7 4.1Z"
                        : "M-6.8 1.6Q-4.5 5.7 3.6 4.41Q-1.5 6.5 -5.2 4.15Z"
                    }
                    fill="#582714"
                  />
                  {style === "hooded" && <path d="M-9 -4Q0 -11 8 1Q0 -8 -9 -2" fill="#592b1c" />}
                  {style === "siren" && <path d="M-14 -7Q-8 -3 -4 -5L-8 1Z" fill={ink} />}
                  {lash && (
                    <path
                      d="M-6.7 -.3Q-10.3 -2.7 -11.15 -5.6Q-8.8 -3.5 -6.9 -4.2Q-8.4 -6.1 -7.92 -7.85Q-6.59 -5.4 -4.2 -6.85L-6.3 -3.4Z"
                      fill={ink}
                    />
                  )}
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
    open = laughing || e === "grin" || e === "playful";
  const curve = {
    smile: l.presentation === "female" ? 2.5 : 2.4,
    grin: 2,
    laugh: 2,
    playful: 2,
    serious: -0.8,
    sad: -4,
    sleepy: 1,
    shy: 2.6,
    smirk: 3.75,
    angry: -3.8,
    surprised: 0,
  }[e];
  const female = l.presentation === "female";
  const width =
    (female ? 0.935 : 1.04) * (e === "shy" ? 0.78 : e === "serious" ? 0.88 : laughing ? 1.12 : 1);
  const baseline =
    (female ? 76.3 : 75.6) +
    (e === "sad" || e === "angry" ? 2 : open ? -1.6 : e === "surprised" ? 1.1 : 0) +
    ((l.height ?? 50) - 50) * 0.028;
  return (
    <g transform={`translate(60 ${baseline}) rotate(${e === "smirk" ? -13 : 0}) scale(${width} 1)`}>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={mix(lip, ink, 0.36)} />
          <stop offset=".7" stopColor={lip} />
          <stop offset="1" stopColor={mix(lip, "#ffe2b6", 0.42)} />
        </linearGradient>
      </defs>
      {e === "smile" ? (
        <>
          <path
            d="M-5.8 2Q0 5.8 5.7 2Q2.5 7.4 -1 6.8Q-4.5 6 -5.8 2"
            fill={mix(lip, "#e9916f", 0.4)}
            opacity={female ? 0.33 : 0.2}
          />
          {(female || l.lips !== undefined) && (
            <path
              d="M-8 0C-5.8 .83 -3.3 -.22 -1.5 .15L0 .6L1.8 .1C3.8 -.26 5.8 .8 8 0C5.3 1.75 3 5.2 -.4 5.22Q-4.4 5 -8 0"
              fill={"url(#" + id + ")"}
            />
          )}
          <path
            d="M-8.42 -.72Q-7.3 .1 -5.5 .42Q0 .94 5.45 .47Q7.4 .15 8.4 -.72Q8.1 .9 5.56 1.46Q.5 2.08 -5.67 1.4Q-8.23 .85 -8.42 -.72"
            fill={ink}
          />
          <path
            d={
              female ? "M-3 5.1Q0 5.8 3.1 5.06Q.2 6.74 -3 5.1" : "M-3.1 4Q0 4.5 3.4 4Q0 5.55 -3.1 4"
            }
            fill="#6a2819"
          />
          <path
            d="M-.9 3Q.35 3.55 1.7 2.95"
            fill="none"
            stroke="#ffe0b3"
            opacity={female ? 0.66 : 0.39}
            strokeLinecap="round"
            strokeWidth=".42"
          />
        </>
      ) : e === "surprised" ? (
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
              <path d={`M-7 .35Q0 ${curve + 0.15} 7 .35Q0 5.6 -7 .35`} fill="#fff7e8" />
              {laughing && <path d="M-4 6Q0 3 4 6Q0 9 -4 6" fill="#f38c81" />}
              {e === "playful" && (
                <g strokeLinejoin="round" strokeLinecap="round">
                  <path
                    d="M-.25 3.9 Q1.9 2.35 5.12 2.72 L4.65 5.97 C4.05 9.3 -.83 8.6 -.5 5.38 Z"
                    fill="#f78b87"
                    stroke="#260e12"
                    strokeWidth=".8"
                  />
                  <path
                    d="M.12 4.04 Q2 2.83 4.66 3.06 L4.51 4.05 Q2.15 3.7 .04 4.95Z"
                    fill="#d45664"
                  />
                  <path
                    d="M2.6 3.34 Q2.13 4.17 2.12 5.11"
                    fill="none"
                    stroke="#9f3446"
                    strokeWidth=".41"
                  />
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

// The standard uniform follows the master sheet. Keep the neck, collar and
// knot on the same centerline as the jaw at every portrait size.
function StudioTuxedo({ look }: { look: BartenderLook }) {
  const id = usePaint(),
    male = look.presentation === "male";
  const skin = mix(skinColorFor(look), "#663019", 0.075);
  return (
    <g stroke="#090609" strokeWidth="1.28" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={id + "jacket"} x1="0" x2=".18" y2="1">
          <stop stopColor="#38363a" />
          <stop offset=".32" stopColor="#212025" />
          <stop offset="1" stopColor="#141317" />
        </linearGradient>
        <linearGradient id={id + "collar"} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#b3a8a0" />
          <stop offset=".38" stopColor="#ffffff" />
          <stop offset=".93" stopColor="#fffdf8" />
          <stop offset="1" stopColor="#d2c9c2" />
        </linearGradient>
        <linearGradient id={id + "silk"} x1="0" y1="0" x2=".23" y2="1">
          <stop stopColor="#36343a" />
          <stop offset=".52" stopColor="#19191b" />
          <stop offset="1" stopColor="#0f0e12" />
        </linearGradient>
      </defs>
      <path
        d={
          male
            ? "M9 159Q10 128 15 116C18 107 34 104 44 95L76 95C86 104 102 107 105 116Q110 128 111 159Z"
            : "M16 159Q17 128 21 116C24 107 39 104 47 96H73C81 104 96 107 99 116Q103 128 104 159Z"
        }
        fill={"url(#" + id + "jacket)"}
        strokeWidth="1.65"
      />
      <path
        d={male ? "M60 158L41.5 100L46.7 91H73.3L78.5 100Z" : "M60 158L46.3 99L50 92H70L73.7 99Z"}
        fill="#fffcf9"
      />
      <path d="M60 118V156" stroke="#c8c1bf" strokeWidth=".55" />
      <path
        d={
          male
            ? "M46.7 76V95Q47 98 60 107Q73 98 73.3 95V76Z"
            : "M50 76V95Q50 98 60 107Q70 98 70 95V76Z"
        }
        fill={skin}
        strokeWidth="1.55"
      />
      <path
        d={
          male
            ? "M47.45 77V88.1Q56.6 96.7 60 96Q64.2 96.4 72.55 88V77Z"
            : "M50.8 77V90.1Q57.2 95.56 60 95.2Q63.65 95 69.2 90.1V77Z"
        }
        stroke="none"
        fill={mix(skin, "#731d0d", 0.53)}
      />
      {[false, true].map((second) => (
        <g key={String(second)} transform={second ? flip : undefined}>
          <path
            d={
              male
                ? "M13 153Q13 114 22 111L37 104Q18 115 13 153"
                : "M19 153Q20 115 27 112L40 105Q23 115 19 153"
            }
            fill="#62606a"
            opacity=".27"
            stroke="none"
          />
          <path
            d="M28 158Q27 136 25 128Q29 137 30 142L31 136L31 158"
            fill="#0d0c10"
            stroke="none"
          />
          <path
            d={
              male
                ? "M42.6 96L29 112L38 115.7L31 119L58.6 158H60Z"
                : "M46.3 96L34 112L42 115.7L35 119L59.1 158H60Z"
            }
            fill={"url(#" + id + "silk)"}
          />
          <path
            d={
              male
                ? "M42.1 98L31 111.5L39 115L34 111L42.3 106Z"
                : "M46.1 98L36.1 111.5L43 115L39 111L46.3 106Z"
            }
            fill="#514b57"
            opacity=".24"
            stroke="none"
          />
          <path
            d={
              male
                ? "M46.55 88.3L46.8 94Q47.6 97 60 106.8L58 111L45 114Q39.8 97.2 46.55 88.3Z"
                : "M49.9 89L50 94.2Q50.4 97.7 60 106.8L58 111L46.5 111.5Q43.2 98.5 49.9 89Z"
            }
            fill={"url(#" + id + "collar)"}
          />
          <path
            d="M57.6 108.9C44.1 101 44.7 103 45.7 116.4C46 121 51.4 118.7 57.9 114.5Z"
            fill={"url(#" + id + "silk)"}
            strokeWidth="1.45"
          />
          <path
            d="M46.5 107Q46 103 54.9 108.4Q51 107 46.5 107M47 117Q47.1 118.4 55 114.6Q49 116.3 47 117"
            stroke="none"
            fill="#eee2d6"
            opacity=".16"
          />
          <path
            d="M57.2 110.2L50 109.5L54.6 111.9L49.3 114.7L57.3 113.3"
            stroke="none"
            fill="#0e0b0c"
          />
        </g>
      ))}
      <rect x="56.65" y="108.1" width="6.7" height="7.3" rx="2.25" fill={"url(#" + id + "silk)"} />
      <path
        d="M57.6 110.74Q58 108.2 62.2 109.7Q60 109.9 57.6 110.74"
        stroke="none"
        fill="#fff"
        opacity=".27"
      />
      {[124, 136, 148].map((y) => (
        <g key={y}>
          <circle cx="60" cy={y} r="1.45" fill="#171519" strokeWidth=".68" />
          <circle cx="59.6" cy={y - 0.48} r=".29" stroke="none" fill="#aeaaac" />
        </g>
      ))}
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
  if (o.id === "tuxedo") return <StudioTuxedo look={look} />;
  const fabric = vest || apron ? o.inner : o.main,
    trim = o.trim;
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
