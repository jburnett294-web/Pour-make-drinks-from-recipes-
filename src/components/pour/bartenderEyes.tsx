// Big glossy eyes, bold brows and mouths in the illustrated ChatGPT reference style.
// The shared light is upper-left on each eye: one large glint upper-left and
// one small glint lower-right.

import type { ReactNode } from "react";

import type { ExpressionId, EyeStyleId, PresentationId } from "@/lib/bartender";

import { INK } from "./bartenderFace";
import { mixHex } from "./bartenderHair";

const DARK = "#100805";
const BROW = "#1b0e09";
const EYE_L = 43.8;
const EYE_R = 76.2;
const EYE_Y = 61;
const MIRROR = "translate(120 0) scale(-1 1)";
const WHITE = "#fffaf2";

function starPoints(cx: number, cy: number, outer: number, inner: number, count = 5): string {
  const points: string[] = [];
  for (let index = 0; index < count * 2; index += 1) {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (index * Math.PI) / count;
    points.push(
      `${(cx + Math.cos(angle) * radius).toFixed(2)} ${(cy + Math.sin(angle) * radius).toFixed(2)}`,
    );
  }
  return points.join(" L");
}

type EyeSide = "left" | "right";

/** One glint of an eye. Both eyes share the same upper-left light. */
function EyeShine({
  side,
  x,
  y,
  r = 1,
  star = 0,
  color = "#ffffff",
  opacity = 1,
  kind = "primary",
}: {
  side: EyeSide;
  x: number;
  y: number;
  r?: number;
  star?: number;
  color?: string;
  opacity?: number;
  kind?: "primary" | "secondary";
}) {
  return (
    <g
      className="ba-eye-shine"
      data-eye={side}
      data-eye-light={kind}
      data-light-x={x.toFixed(2)}
      data-light-y={y.toFixed(2)}
    >
      {star > 0 ? (
        <path
          d={`M${starPoints(x, y, star, star * 0.42, 4)} Z`}
          fill={color}
          opacity={opacity}
          strokeLinejoin="round"
        />
      ) : (
        <circle cx={x} cy={y} r={r} fill={color} opacity={opacity} />
      )}
    </g>
  );
}

/** Paired eye glints that share one light direction: upper left of each eye. */
function EyeShines({
  centers = [EYE_L, EYE_R],
  y = EYE_Y,
  r = 2.35,
  dx = -2.7,
  dy = -2.8,
  star = 0,
  color = "#ffffff",
  opacity = 1,
  second = true,
  secondStar = 0,
  secondDx = 2.45,
  secondDy = 2.7,
  secondR = 0.98,
  secondOpacity = 0.95,
  eyes = "both",
}: {
  centers?: [number, number];
  y?: number;
  r?: number;
  dx?: number;
  dy?: number;
  star?: number;
  color?: string;
  opacity?: number;
  second?: boolean;
  secondStar?: number;
  secondDx?: number;
  secondDy?: number;
  secondR?: number;
  secondOpacity?: number;
  eyes?: "both" | EyeSide;
}) {
  const sides: EyeSide[] = eyes === "both" ? ["left", "right"] : [eyes];
  return (
    <>
      {sides.map((side) => {
        const center = centers[side === "left" ? 0 : 1];
        return (
          <g key={side}>
            <EyeShine
              side={side}
              x={center + dx}
              y={y + dy}
              r={r}
              star={star}
              color={color}
              opacity={opacity}
            />
            {second ? (
              <EyeShine
                side={side}
                kind="secondary"
                x={center + secondDx}
                y={y + secondDy}
                r={secondR}
                star={secondStar}
                color={color}
                opacity={secondOpacity}
              />
            ) : null}
          </g>
        );
      })}
    </>
  );
}

function eyeTone(hex: string) {
  return {
    rim: mixHex(hex, "#160c08", 0.35),
    mid: mixHex(hex, "#e8a35c", 0.32),
    glow: mixHex(hex, "#ffe2b8", 0.62),
  };
}

type Tone = ReturnType<typeof eyeTone>;

/** Big dark-brown iris with a warm lower glow, large pupil and dark rim. */
function Iris({
  ix,
  iy,
  r,
  tone,
  star = false,
}: {
  ix: number;
  iy: number;
  r: number;
  tone: Tone;
  star?: boolean;
}) {
  if (star) {
    return (
      <g>
        <path
          d={`M${starPoints(ix, iy, r, r * 0.52)} Z`}
          fill={tone.rim}
          stroke={DARK}
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path d={`M${starPoints(ix, iy, r * 0.66, r * 0.34)} Z`} fill={tone.mid} />
        <circle cx={ix} cy={iy + 0.1} r={r * 0.32} fill="#0c0704" />
      </g>
    );
  }
  return (
    <g>
      <circle cx={ix} cy={iy} r={r} fill={tone.rim} stroke={DARK} strokeWidth="1.3" />
      <path
        d={`M${(ix - r * 0.86).toFixed(2)} ${(iy + 0.4).toFixed(2)} C${(ix - r * 0.64).toFixed(2)} ${(iy + r * 0.96).toFixed(2)} ${(ix + r * 0.64).toFixed(2)} ${(iy + r * 0.96).toFixed(2)} ${(ix + r * 0.86).toFixed(2)} ${(iy + 0.4).toFixed(2)} C${(ix + r * 0.42).toFixed(2)} ${(iy + r * 0.4).toFixed(2)} ${(ix - r * 0.42).toFixed(2)} ${(iy + r * 0.4).toFixed(2)} ${(ix - r * 0.86).toFixed(2)} ${(iy + 0.4).toFixed(2)} Z`}
        fill={tone.mid}
        opacity="0.96"
      />
      <ellipse
        cx={ix}
        cy={iy + r * 0.58}
        rx={r * 0.46}
        ry={r * 0.2}
        fill={tone.glow}
        opacity="0.72"
      />
      <circle cx={ix} cy={iy - 0.15} r={r * 0.47} fill="#0c0704" />
      <path
        d={`M${(ix - r * 0.8).toFixed(2)} ${(iy - r * 0.22).toFixed(2)} Q${ix} ${(iy - r * 1.06).toFixed(2)} ${(ix + r * 0.8).toFixed(2)} ${(iy - r * 0.22).toFixed(2)} Q${ix} ${(iy - r * 0.62).toFixed(2)} ${(ix - r * 0.8).toFixed(2)} ${(iy - r * 0.22).toFixed(2)} Z`}
        fill={DARK}
        opacity="0.42"
      />
    </g>
  );
}

/** Reference-style round eye: white sclera, huge iris, thick lid and outer lashes. */
function OpenEye({
  cx = EYE_L,
  cy = EYE_Y,
  rx = 9.4,
  ry = 9,
  irisR = 7.15,
  irisDx = 0,
  irisDy = 0.1,
  tone,
  lash = false,
  lid = true,
  starIris = false,
  lidDrop = 0,
}: {
  cx?: number;
  cy?: number;
  rx?: number;
  ry?: number;
  irisR?: number;
  irisDx?: number;
  irisDy?: number;
  tone: Tone;
  lash?: boolean;
  lid?: boolean;
  starIris?: boolean;
  lidDrop?: number;
}) {
  const ix = cx + irisDx;
  const iy = cy + irisDy;
  const outer = cx <= 60 ? -1 : 1;
  const extra = lash ? 0.9 : 0.25;
  const lidTop = cy - ry - 1 + lidDrop;
  const lidY0 = cy + 1 + lidDrop * 0.55;
  const lidY1 = cy + 0.2 + lidDrop * 0.4;
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={WHITE} stroke={INK} strokeWidth="2.1" />
      <Iris ix={ix} iy={iy} r={irisR} tone={tone} star={starIris} />
      {lid ? (
        <>
          <path
            d={`M${(cx - rx - 0.6).toFixed(2)} ${lidY0.toFixed(2)} C${(cx - rx - 0.2).toFixed(2)} ${(cy - ry * 0.6 + lidDrop * 0.7).toFixed(2)} ${(cx - rx * 0.55).toFixed(2)} ${lidTop.toFixed(2)} ${cx.toFixed(2)} ${lidTop.toFixed(2)} C${(cx + rx * 0.6).toFixed(2)} ${lidTop.toFixed(2)} ${(cx + rx + 0.4).toFixed(2)} ${(cy - ry * 0.5 + lidDrop * 0.5).toFixed(2)} ${(cx + rx + 0.6).toFixed(2)} ${lidY1.toFixed(2)}`}
            fill="none"
            stroke={INK}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d={`M${(cx + outer * (rx - 1.4)).toFixed(2)} ${(cy - 2.4).toFixed(2)} L${(cx + outer * (rx + 1.6 + extra)).toFixed(2)} ${(cy - 5.6 - extra).toFixed(2)}`}
            fill="none"
            stroke={INK}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d={`M${(cx + outer * (rx - 3.2)).toFixed(2)} ${(cy - 5.8).toFixed(2)} L${(cx + outer * (rx - 0.8 + extra)).toFixed(2)} ${(cy - 8.8 - extra).toFixed(2)}`}
            fill="none"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {lash ? (
            <path
              d={`M${(cx + outer * (rx - 0.2)).toFixed(2)} ${(cy + 2.2).toFixed(2)} L${(cx + outer * (rx + 2.1)).toFixed(2)} ${(cy + 3.6).toFixed(2)}`}
              fill="none"
              stroke={INK}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          ) : null}
        </>
      ) : null}
    </g>
  );
}

function HappyClosure({ lash = false }: { lash?: boolean }) {
  return (
    <g>
      <path
        d="M34.4 63.8 C37.2 56.4 50.4 56.4 53.2 63.8"
        fill="none"
        stroke={INK}
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <path
        d="M35 61.6 L32.2 59.4"
        fill="none"
        stroke={INK}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M37.2 58.8 L35.4 55.8"
        fill="none"
        stroke={INK}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {lash ? (
        <path
          d="M35.8 65.2 L33.4 67"
          fill="none"
          stroke={INK}
          strokeWidth="2"
          strokeLinecap="round"
        />
      ) : null}
    </g>
  );
}

/** Almond-shaped sharp eye used by the Sharp style. */
function SharpEye({ tone }: { tone: Tone }) {
  return (
    <g>
      <path
        d="M33.2 62.8 C36 56.6 42.4 52.6 49.6 53.2 C52.6 53.6 54.8 56 55.8 59.4 C53.4 65.8 47.2 69.6 40.4 68.8 C36.4 68.2 33.8 66 33.2 62.8 Z"
        fill={WHITE}
        stroke={INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <Iris ix={45.2} iy={61.1} r={6.7} tone={tone} />
      <path
        d="M33 62.6 C35.8 56.4 42.4 52.2 49.8 53 C52.8 53.4 55 55.8 55.8 59.2"
        fill="none"
        stroke={INK}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M34.2 61.6 L30.6 58.2 M36.8 56.6 L33.6 53.2 M40.8 54.2 L39.2 50.6 M34.6 65 L32 66.6"
        fill="none"
        stroke={INK}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </g>
  );
}

export function Eyes({
  style,
  eyeColor,
  presentation = "male",
}: {
  style: EyeStyleId;
  eyeColor: string;
  presentation?: PresentationId;
}) {
  const tone = eyeTone(eyeColor);
  const female = presentation === "female";
  const pair = (eye: ReactNode) => (
    <>
      {eye}
      <g transform={MIRROR}>{eye}</g>
    </>
  );

  if (style === "happy") {
    return pair(<HappyClosure lash={female} />);
  }

  if (style === "content") {
    return (
      <>
        {pair(<OpenEye tone={tone} rx={9.2} ry={8.1} irisR={6.95} lidDrop={1.1} lash={female} />)}
        <EyeShines dx={-2.55} dy={-2.5} r={2.2} secondDx={2.35} secondDy={2.55} secondR={0.92} />
      </>
    );
  }

  if (style === "wink") {
    return (
      <>
        <OpenEye tone={tone} lash={female} />
        <EyeShines eyes="left" />
        <g transform={MIRROR}>
          <HappyClosure lash={female} />
        </g>
      </>
    );
  }

  if (style === "sleepy") {
    return (
      <>
        {pair(<OpenEye tone={tone} rx={8.9} ry={8} irisR={6.7} lidDrop={2.2} lash={female} />)}
        <EyeShines dx={-2.5} dy={-2.25} r={2.05} secondDx={2.3} secondDy={2.4} secondR={0.86} />
      </>
    );
  }

  if (style === "sharp") {
    return (
      <>
        {pair(<SharpEye tone={tone} />)}
        <EyeShines
          centers={[45.2, 74.8]}
          dx={-2.5}
          dy={-2.5}
          r={2.25}
          secondDx={2.3}
          secondDy={2.4}
          secondR={0.94}
        />
      </>
    );
  }

  if (style === "wide") {
    return (
      <>
        {pair(<OpenEye tone={tone} rx={10.1} ry={9.6} irisR={7.25} lash={female} />)}
        <EyeShines dx={-2.85} dy={-2.95} r={2.5} secondDx={2.55} secondDy={2.85} secondR={1.02} />
      </>
    );
  }

  if (style === "side") {
    const sideEye = (cx: number) => (
      <OpenEye cx={cx} tone={tone} irisDx={2} irisDy={0.1} irisR={7} lash={female} />
    );
    return (
      <>
        {sideEye(EYE_L)}
        {sideEye(EYE_R)}
        <EyeShines centers={[EYE_L + 2, EYE_R + 2]} />
      </>
    );
  }

  if (style === "sparkle") {
    return (
      <>
        {pair(<OpenEye tone={tone} lash={female} />)}
        <EyeShines star={3.6} color="#fff9df" secondDx={2.45} secondDy={2.7} secondR={1.05} />
      </>
    );
  }

  if (style === "lash") {
    const extraLashes = (
      <>
        <path
          d="M36.4 67.2 L34.4 69.6 M39.8 69.4 L38.6 71.8"
          fill="none"
          stroke={INK}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </>
    );
    return (
      <>
        {pair(<OpenEye tone={tone} lash />)}
        {pair(extraLashes)}
        <EyeShines r={2.45} secondR={1} />
      </>
    );
  }

  if (style === "star") {
    return (
      <>
        {pair(<OpenEye tone={tone} starIris lash={female} />)}
        <EyeShines star={3.2} color="#fff9df" secondR={0.92} />
      </>
    );
  }

  if (style === "cat") {
    const catEye = (
      <>
        <OpenEye tone={tone} rx={9.3} ry={8.1} irisR={7} lash={false} />
        <path
          d="M35.4 58.2 L31.4 54.4 M38 55.6 L35 51.8 M41.2 54 L39.6 50.4 M35.8 64.6 L33.2 66.4"
          fill="none"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </>
    );
    return (
      <>
        {pair(catEye)}
        <EyeShines dx={-2.65} dy={-2.7} r={2.3} secondDx={2.4} secondDy={2.6} secondR={0.95} />
      </>
    );
  }

  if (style === "gentle") {
    const gentleLash = (
      <path
        d="M37 68.6 Q43.8 71.4 50.6 68.2"
        fill="none"
        stroke={INK}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.5"
      />
    );
    return (
      <>
        {pair(<OpenEye tone={tone} rx={9.4} ry={8.8} irisR={7.1} lash={female} />)}
        {pair(gentleLash)}
        <EyeShines dx={-2.7} dy={-2.8} r={2.3} secondDx={2.45} secondDy={2.7} secondR={0.95} />
      </>
    );
  }

  if (style === "bright") {
    return (
      <>
        {pair(<OpenEye tone={tone} rx={9.7} ry={9.3} irisR={7.35} lash={female} />)}
        <EyeShines
          dx={-2.75}
          dy={-2.85}
          star={3.4}
          color="#fff9df"
          secondDx={2.5}
          secondDy={2.75}
          secondStar={1.4}
        />
      </>
    );
  }

  // Soft (default) open eye.
  return (
    <>
      {pair(
        <g>
          <path d="M35 62 Q43 48 52 61 Q44 70 35 62" fill="#fff2df" />
          <Iris ix={43.8} iy={61} r={6.3} tone={tone} />
          <path
            d="M34 61 C37 51 49 51 53 60 Q43 51 34 61"
            fill={INK}
            stroke={INK}
            strokeWidth="1.6"
          />
          {female && <path d="M36 59l-4 -4 M39 56l-2 -4" stroke={INK} strokeWidth="2" />}
        </g>,
      )}
      <EyeShines r={1.65} secondR={0.75} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Eyebrows                                                            */
/* ------------------------------------------------------------------ */

function browPath(expression: ExpressionId, presentation: PresentationId): string {
  const female = presentation === "female";
  switch (expression) {
    case "grin":
      return female ? "M35.4 47.8 Q43.4 41.4 53.2 44.8" : "M35 48.2 Q43.4 41.8 53.6 45.2";
    case "laugh":
      return female ? "M35.2 47.6 Q43.4 41 53.2 44.6" : "M34.8 48 Q43.4 41.4 53.6 45";
    case "smirk":
      return female ? "M35.6 48.4 Q43.4 42.4 53.2 45.6" : "M35.2 48.6 Q43.4 42.8 53.6 46";
    case "shy":
      return female ? "M35.8 49.2 Q43.6 44 53.4 45.4" : "M35.4 49.4 Q43.6 44.4 53.6 45.8";
    case "playful":
      return female ? "M35.4 46.8 Q43.4 40.8 53.2 44" : "M35 47.2 Q43.4 41.2 53.6 44.4";
    case "surprised":
      return female ? "M35.4 46.6 Q43.4 40.2 53.2 43.6" : "M35 47 Q43.4 40.6 53.6 44";
    case "sad":
      return female ? "M35.6 49.6 Q43.6 46 53.6 43.2" : "M35.2 49.8 Q43.6 46.2 53.8 43.6";
    case "serious":
      return female ? "M35.6 47.6 Q43.4 44.6 53.4 45.8" : "M35.2 47.8 Q43.4 44.8 53.6 46.2";
    case "angry":
      return female ? "M35.4 45 Q43.6 45.6 53.6 50.2" : "M35 44.8 Q43.6 45.4 53.8 50.4";
    case "sleepy":
      return female ? "M35.8 49.4 Q43.4 47 53.2 47.8" : "M35.4 49.6 Q43.4 47.2 53.6 48.2";
    default:
      return female ? "M35.6 48.4 Q43.4 42.4 53.2 45.6" : "M35.2 48.6 Q43.4 42.8 53.6 46";
  }
}

export function Brows({
  expression,
  presentation = "male",
}: {
  expression: ExpressionId;
  presentation?: PresentationId;
}) {
  const width = presentation === "male" ? 4.3 : 3.7;
  const stroke = {
    fill: "none" as const,
    stroke: BROW,
    strokeWidth: width,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  const left = browPath(expression, presentation);

  if (expression === "smirk") {
    return (
      <>
        <path d={left} {...stroke} />
        <path
          d={
            presentation === "male"
              ? "M84.8 46.8 Q76.6 40.6 66.4 44.6"
              : "M84.6 46.6 Q76.6 40.4 66.8 44.4"
          }
          {...stroke}
        />
      </>
    );
  }
  if (expression === "playful") {
    return (
      <>
        <path d={left} {...stroke} />
        <path
          d={
            presentation === "male"
              ? "M84.8 49.4 Q76.6 44.4 66.4 46.4"
              : "M84.4 49.2 Q76.6 44.2 66.8 46.2"
          }
          {...stroke}
        />
      </>
    );
  }
  return (
    <>
      <path d={left} {...stroke} />
      <g transform={MIRROR}>
        <path d={left} {...stroke} />
      </g>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Mouths                                                              */
/* ------------------------------------------------------------------ */

export function Mouth({ expression, skin }: { expression: ExpressionId; skin: string }) {
  const line = {
    fill: "none",
    stroke: INK,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  const mouthDark = mixHex(skin, "#2c0d10", 0.82);
  const tongue = "#f08e96";
  const tooth = "#fffdf7";

  if (expression === "grin") {
    return (
      <g>
        <path
          d="M50.8 75.8 Q60 78 69.2 75.8 Q67.8 83 60 83.4 Q52.2 83 50.8 75.8 Z"
          fill={mouthDark}
          stroke={INK}
          strokeWidth="2.7"
          strokeLinejoin="round"
        />
        <path
          d="M52.4 76.6 Q60 78.6 67.6 76.6 L66.8 79.2 Q60 80.8 53.2 79.2 Z"
          fill={tooth}
          stroke={INK}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>
    );
  }
  if (expression === "laugh") {
    return (
      <g>
        <path
          d="M50.2 75.4 Q60 77.6 69.8 75.4 Q68.4 85.2 60 85.6 Q51.6 85.2 50.2 75.4 Z"
          fill={mouthDark}
          stroke={INK}
          strokeWidth="2.7"
          strokeLinejoin="round"
        />
        <path
          d="M52 76.2 Q60 78.2 68 76.2 L67 79.8 Q60 81.4 53 79.8 Z"
          fill={tooth}
          stroke={INK}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M56.4 82.8 Q60 81 63.6 82.8 Q62.4 85 60 85 Q57.6 85 56.4 82.8 Z"
          fill={tongue}
          stroke={INK}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>
    );
  }
  if (expression === "smirk") {
    return (
      <g>
        <path d="M50.8 78.4 Q55.2 82.4 60.8 81.4 Q66 80.4 69.2 75.6" {...line} strokeWidth="3.1" />
        <path d="M68.8 74.6 Q69.8 75.2 70.2 76.2" {...line} strokeWidth="2.2" />
      </g>
    );
  }
  if (expression === "shy") {
    return (
      <g>
        <path d="M53.8 78.8 Q56.9 81.2 60 79.6 Q63.1 81.2 66.2 78.8" {...line} strokeWidth="2.9" />
        <ellipse cx="38.6" cy="70.4" rx="6.6" ry="3.6" fill="#ef6c60" opacity="0.3" />
        <ellipse cx="81.4" cy="70.4" rx="6.6" ry="3.6" fill="#ef6c60" opacity="0.3" />
      </g>
    );
  }
  if (expression === "playful") {
    return (
      <g>
        <path
          d="M52.2 76.2 Q60 78.6 67.8 76.2 Q66.8 83 60 83.4 Q53.2 83 52.2 76.2 Z"
          fill={mouthDark}
          stroke={INK}
          strokeWidth="2.7"
          strokeLinejoin="round"
        />
        <path
          d="M53.6 76.8 Q60 79 66.4 76.8 L65.6 79.4 Q60 81 54.4 79.4 Z"
          fill={tooth}
          stroke={INK}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <path
          d="M58.4 81.4 Q59 85.6 62.6 85.2 Q65.6 84.4 64.4 80.8 Z"
          fill={tongue}
          stroke={INK}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      </g>
    );
  }
  if (expression === "surprised") {
    return (
      <g>
        <ellipse
          cx="60"
          cy="80"
          rx="3.4"
          ry="4.2"
          fill={mouthDark}
          stroke={INK}
          strokeWidth="2.7"
        />
        <ellipse cx="60" cy="81.2" rx="1.7" ry="1.8" fill={tongue} opacity="0.75" />
      </g>
    );
  }
  if (expression === "sad") {
    return <path d="M52.4 81.4 Q60 76.2 67.6 81.4" {...line} strokeWidth="3.1" />;
  }
  if (expression === "serious") {
    return <path d="M53.4 79.4 Q60 78.2 66.6 79.4" {...line} strokeWidth="3.1" />;
  }
  if (expression === "angry") {
    return (
      <g>
        <path
          d="M52.2 77 Q60 76 67.8 77 L66.8 82.2 Q60 83.4 53.2 82.2 Z"
          fill={tooth}
          stroke={INK}
          strokeWidth="2.7"
          strokeLinejoin="round"
        />
        <path
          d="M57 76.6 L56.8 82.8 M63 76.6 L63.2 82.8 M60 76.3 V83.1"
          fill="none"
          stroke={INK}
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.55"
        />
      </g>
    );
  }
  if (expression === "sleepy") {
    return (
      <g>
        <ellipse
          cx="60"
          cy="80"
          rx="2.5"
          ry="3.2"
          fill={mouthDark}
          stroke={INK}
          strokeWidth="2.6"
        />
        <path
          d="M58.6 78 Q59.6 77.2 60.8 77.4"
          fill="none"
          stroke="#ffd8c4"
          strokeWidth="1.1"
          strokeLinecap="round"
          opacity="0.5"
        />
      </g>
    );
  }
  // Closed smile, the default reference look.
  return <path d="M50 75 Q60 82 70 75" {...line} strokeWidth="2.3" />;
}
