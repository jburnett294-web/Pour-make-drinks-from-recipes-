// Clean flat cartoon eyes, brows and mouths for the Pour bartender.
// Big round eyes with one upper-left light source: a large glint upper-left
// and a small glint lower-right on both eyes.

import type { ReactNode } from "react";

import type { ExpressionId, EyeStyleId, PresentationId } from "@/lib/bartender";

import { INK } from "./bartenderFace";
import { mixHex } from "./bartenderHair";

const DARK = "#1a0f0a";
const BROW = "#3b2418";
const EYE_L = 46.8;
const EYE_R = 73.2;
const EYE_Y = 52.6;
const MIRROR = "translate(120 0) scale(-1 1)";
const WHITE = "#fffdf8";

function starPoints(cx: number, cy: number, outer: number, inner: number, count = 5): string {
  const points: string[] = [];
  for (let index = 0; index < count * 2; index += 1) {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (index * Math.PI) / count;
    points.push(`${(cx + Math.cos(angle) * radius).toFixed(2)} ${(cy + Math.sin(angle) * radius).toFixed(2)}`);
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
  r = 1.7,
  dx = -1.95,
  dy = -1.9,
  star = 0,
  color = "#ffffff",
  opacity = 1,
  second = true,
  secondStar = 0,
  secondDx = 1.85,
  secondDy = 1.75,
  secondR = 0.75,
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
    rim: mixHex(hex, "#120a07", 0.3),
    mid: mixHex(hex, "#e0a060", 0.35),
    glow: mixHex(hex, "#ffe2b8", 0.55),
  };
}

type Tone = ReturnType<typeof eyeTone>;

/** Clean round eye: white sclera, dark iris with a warm lower glow, bold upper lid. */
function OpenEye({
  cx = EYE_L,
  cy = EYE_Y,
  rx = 7.4,
  ry = 6.8,
  irisR = 5.35,
  irisDx = 0,
  irisDy = 0.1,
  tone,
  lid = true,
  lash = false,
  lowerShadow = false,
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
  lid?: boolean;
  lash?: boolean;
  lowerShadow?: boolean;
  starIris?: boolean;
  lidDrop?: number;
}) {
  const ix = cx + irisDx;
  const iy = cy + irisDy;
  const pupil = irisR * 0.5;
  const lidY = cy + 0.2 + lidDrop;
  const lidTop = cy - ry - 0.6 + lidDrop * 2;
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={WHITE} stroke={INK} strokeWidth="1.9" />
      {starIris ? (
        <>
          <path
            d={`M${starPoints(ix, iy, irisR, irisR * 0.5)} Z`}
            fill={tone.rim}
            stroke={DARK}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path d={`M${starPoints(ix, iy, irisR * 0.68, irisR * 0.34)} Z`} fill={tone.mid} />
          <circle cx={ix} cy={iy + 0.1} r={irisR * 0.3} fill={DARK} />
        </>
      ) : (
        <>
          <circle cx={ix} cy={iy} r={irisR} fill={tone.rim} />
          <path
            d={`M${(ix - irisR * 0.9).toFixed(2)} ${(iy + 0.2).toFixed(2)} C${(ix - irisR * 0.7).toFixed(2)} ${(iy + irisR * 0.95).toFixed(2)} ${(ix + irisR * 0.7).toFixed(2)} ${(iy + irisR * 0.95).toFixed(2)} ${(ix + irisR * 0.9).toFixed(2)} ${(iy + 0.2).toFixed(2)} C${(ix + irisR * 0.5).toFixed(2)} ${(iy + irisR * 0.45).toFixed(2)} ${(ix - irisR * 0.5).toFixed(2)} ${(iy + irisR * 0.45).toFixed(2)} ${(ix - irisR * 0.9).toFixed(2)} ${(iy + 0.2).toFixed(2)} Z`}
            fill={tone.mid}
            opacity="0.95"
          />
          <circle cx={ix} cy={iy + 0.1} r={pupil} fill={DARK} />
        </>
      )}
      {lid ? (
        <>
          <path
            d={`M${(cx - rx - 0.1).toFixed(2)} ${lidY.toFixed(2)} C${(cx - rx - 0.1).toFixed(2)} ${lidTop.toFixed(2)} ${(cx + rx + 0.1).toFixed(2)} ${lidTop.toFixed(2)} ${(cx + rx + 0.1).toFixed(2)} ${lidY.toFixed(2)}`}
            fill="none"
            stroke={INK}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {lash ? (
            <path
              d={`M${(cx - rx + 0.5).toFixed(2)} ${(cy - 1.4).toFixed(2)} Q${(cx - rx - 0.8).toFixed(2)} ${(cy - 2).toFixed(2)} ${(cx - rx - 1.5).toFixed(2)} ${(cy - 3.1).toFixed(2)}`}
              fill="none"
              stroke={INK}
              strokeWidth="2"
              strokeLinecap="round"
            />
          ) : null}
        </>
      ) : null}
      {lowerShadow ? (
        <path
          d={`M${(cx - rx + 1.6).toFixed(2)} ${(cy + ry - 0.4).toFixed(2)} Q${cx} ${(cy + ry + 1.2).toFixed(2)} ${(cx + rx - 1.6).toFixed(2)} ${(cy + ry - 0.4).toFixed(2)}`}
          fill="none"
          stroke={INK}
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.22"
        />
      ) : null}
    </g>
  );
}

function HappyClosure({ cy = EYE_Y, lash = false }: { cy?: number; lash?: boolean }) {
  return (
    <g>
      <path
        d={`M40.2 ${cy + 1} Q46.8 ${cy - 6.4} 53.4 ${cy + 1}`}
        fill="none"
        stroke={INK}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {lash ? (
        <path
          d={`M41.4 ${cy - 1.6} L39.6 ${cy - 3.4}`}
          fill="none"
          stroke={INK}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      ) : null}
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
    const cy = 53.6;
    const contentEye = (
      <>
        <ellipse cx={EYE_L} cy={cy} rx="7.2" ry="5.6" fill={WHITE} stroke={INK} strokeWidth="1.9" />
        <circle cx={EYE_L} cy={cy + 0.2} r="4.8" fill={tone.rim} />
        <path
          d={`M42.5 ${cy + 0.4} C43.8 ${cy + 4.4} 49.8 ${cy + 4.4} 51.1 ${cy + 0.4} C49.4 ${cy + 2.4} 44.2 ${cy + 2.4} 42.5 ${cy + 0.4} Z`}
          fill={tone.mid}
          opacity="0.95"
        />
        <circle cx={EYE_L} cy={cy + 0.3} r="2.3" fill={DARK} />
        <path
          d="M39.8 54 C40 49.2 43.4 47.2 46.8 47.2 C50.2 47.2 53.6 49.2 53.8 54"
          fill="none"
          stroke={INK}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {female ? (
          <path d="M40.8 52.2 Q39.8 51.8 39.2 50.8" fill="none" stroke={INK} strokeWidth="1.9" strokeLinecap="round" />
        ) : null}
      </>
    );
    return (
      <>
        {pair(contentEye)}
        <EyeShines y={cy} dx={-1.55} dy={-1.35} r={1.35} secondDx={1.45} secondDy={1.3} secondR={0.62} />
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
    const cy = 54;
    const sleepyEye = (
      <>
        <ellipse cx={EYE_L} cy={cy} rx="7.2" ry="5" fill={WHITE} stroke={INK} strokeWidth="1.9" />
        <circle cx={EYE_L} cy={cy + 0.1} r="4.4" fill={tone.rim} />
        <path
          d={`M42.9 ${cy + 0.3} C44.1 ${cy + 4} 49.5 ${cy + 4} 50.7 ${cy + 0.3} C49.2 ${cy + 2.1} 44.4 ${cy + 2.1} 42.9 ${cy + 0.3} Z`}
          fill={tone.mid}
          opacity="0.95"
        />
        <circle cx={EYE_L} cy={cy + 0.2} r="2.1" fill={DARK} />
        <path
          d="M39.8 54.4 C40 49.8 43.4 47.8 46.8 47.8 C50.2 47.8 53.6 49.8 53.8 54.4"
          fill="none"
          stroke={INK}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {female ? (
          <path d="M40.8 52.6 Q39.8 52.2 39.2 51.2" fill="none" stroke={INK} strokeWidth="1.9" strokeLinecap="round" />
        ) : null}
      </>
    );
    return (
      <>
        {pair(sleepyEye)}
        <EyeShines y={cy} dx={-1.4} dy={-1.2} r={1.15} secondDx={1.3} secondDy={1.15} secondR={0.55} />
      </>
    );
  }

  if (style === "sharp") {
    const cy = 52.8;
    const sharpEye = (
      <>
        <path
          d="M40.4 53.8 C42.8 48.2 50.2 47.8 56.2 51.8 C53.4 58.2 44.8 59.2 40.4 53.8 Z"
          fill={WHITE}
          stroke={INK}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <circle cx="48" cy="53" r="4.6" fill={tone.rim} />
        <path
          d="M44 53.2 C45.3 56.8 50.7 56.8 52 53.2 C50.4 55 45.6 55 44 53.2 Z"
          fill={tone.mid}
          opacity="0.95"
        />
        <circle cx="48.1" cy="53.1" r="2.2" fill={DARK} />
        <path
          d="M40.2 53.6 C42.8 48.4 49.6 47.6 56.4 51.4"
          fill="none"
          stroke={INK}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path d="M40.6 53.4 L38.2 51.8" fill="none" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
      </>
    );
    return (
      <>
        {pair(sharpEye)}
        <EyeShines
          centers={[48, 72]}
          y={cy}
          dx={-1.5}
          dy={-1.4}
          r={1.25}
          secondDx={1.35}
          secondDy={1.3}
          secondR={0.58}
        />
      </>
    );
  }

  if (style === "wide") {
    return (
      <>
        {pair(<OpenEye tone={tone} rx={8} ry={7.4} irisR={5.6} irisDy={0.15} lash={female} />)}
        <EyeShines dx={-2.0} dy={-1.95} r={1.8} secondDx={1.9} secondDy={1.85} secondR={0.8} />
      </>
    );
  }

  if (style === "side") {
    const sideEye = (cx: number) => (
      <OpenEye cx={cx} tone={tone} irisDx={1.9} irisDy={0.1} irisR={5.0} lash={female} />
    );
    return (
      <>
        {sideEye(EYE_L)}
        {sideEye(EYE_R)}
        <EyeShines
          centers={[EYE_L + 1.9, EYE_R + 1.9]}
          dx={-1.8}
          dy={-1.85}
          r={1.55}
          secondDx={1.7}
          secondDy={1.7}
          secondR={0.7}
        />
      </>
    );
  }

  if (style === "sparkle") {
    return (
      <>
        {pair(<OpenEye tone={tone} rx={7.5} ry={6.9} irisR={5.4} lash={female} />)}
        <EyeShines
          dx={-1.8}
          dy={-1.75}
          star={2.8}
          color="#fff9df"
          secondDx={1.7}
          secondDy={1.65}
          secondR={0.85}
        />
      </>
    );
  }

  if (style === "lash") {
    const lashes = (
      <>
        <path
          d="M41.6 49.8 L38.8 47.4 M43.6 48 L42 45 M46.4 47.2 L45.8 44.2"
          fill="none"
          stroke={INK}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path d="M42.4 57.2 L40.6 59.2" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
      </>
    );
    return (
      <>
        {pair(<OpenEye tone={tone} />)}
        {pair(lashes)}
        <EyeShines />
      </>
    );
  }

  if (style === "star") {
    return (
      <>
        {pair(<OpenEye tone={tone} starIris lash={female} />)}
        <EyeShines dx={-1.85} dy={-1.8} star={2.2} color="#fff9df" secondDx={1.7} secondDy={1.65} secondR={0.65} />
      </>
    );
  }

  if (style === "cat") {
    const catEye = (
      <>
        <OpenEye tone={tone} rx={7.3} ry={6.2} irisR={5.1} lash={false} />
        <path
          d="M41.4 51.6 C40 49.6 38.6 48 36.8 46.8 M43.4 48.6 L41.6 46.2"
          fill="none"
          stroke={INK}
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path d="M42.8 57.4 L40.8 59" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
      </>
    );
    return (
      <>
        {pair(catEye)}
        <EyeShines dx={-1.9} dy={-1.8} r={1.6} secondDx={1.75} secondDy={1.7} secondR={0.7} />
      </>
    );
  }

  if (style === "gentle") {
    const gentleLash = (
      <>
        <path d="M42 49.8 L40 48 M45.8 47.4 L45 45.2" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        <path
          d="M42.6 57.8 Q46.8 60.2 51.4 57.6"
          fill="none"
          stroke={INK}
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.4"
        />
      </>
    );
    return (
      <>
        {pair(<OpenEye tone={tone} rx={7.4} ry={6.6} irisR={5.2} lash={female} />)}
        {pair(gentleLash)}
        <EyeShines dx={-1.95} dy={-1.85} r={1.65} secondDx={1.8} secondDy={1.75} secondR={0.72} />
      </>
    );
  }

  if (style === "bright") {
    return (
      <>
        {pair(<OpenEye tone={tone} rx={7.6} ry={7} irisR={5.5} lash={female} />)}
        <EyeShines
          dx={-1.9}
          dy={-1.85}
          star={2.6}
          color="#fff9df"
          secondDx={1.8}
          secondDy={1.75}
          secondStar={1.1}
        />
      </>
    );
  }

  // Soft (default) open eye.
  return (
    <>
      {pair(<OpenEye tone={tone} lash={female} />)}
      <EyeShines />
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
      return female ? "M40.6 40.6 Q46.4 36.2 53.6 38" : "M40.2 41 Q46.4 36.4 54 38.4";
    case "laugh":
      return female ? "M40.4 40.2 Q46.4 35.6 53.8 37.6" : "M40 40.6 Q46.4 35.8 54.2 38";
    case "smirk":
      return female ? "M40.8 41.4 Q46.6 37 53.6 39" : "M40.4 41.8 Q46.6 37.4 54 39.4";
    case "shy":
      return female ? "M41 41.6 Q46.6 37.4 53.6 39.4" : "M40.6 42 Q46.6 37.8 54 39.8";
    case "playful":
      return female ? "M40.6 41 Q46.4 36.4 53.6 38.4" : "M40.2 41.4 Q46.4 36.8 54 38.8";
    case "surprised":
      return female ? "M40.6 40.2 Q46.4 35.6 53.6 37.6" : "M40.2 40.6 Q46.4 36 54 38";
    case "sad":
      return female ? "M41 42 Q46.6 38.2 53.6 39" : "M40.6 42.4 Q46.6 38.6 54 39.4";
    case "serious":
      return female ? "M40.8 41.4 Q46.6 37.8 53.6 39.2" : "M40.4 41.8 Q46.6 38.2 54 39.6";
    case "angry":
      return female ? "M40.6 40.8 C44.6 40.2 49.8 41.6 54 43.6" : "M40.2 40.4 C44.6 39.8 50 41.2 54.6 43.6";
    case "sleepy":
      return female ? "M41 42.2 Q46.6 39.8 53.6 40.8" : "M40.6 42.6 Q46.6 40.2 54 41.2";
    default:
      return female ? "M40.8 41.2 Q46.6 36.8 53.6 38.8" : "M40.4 41.6 Q46.6 37 54 39.2";
  }
}

export function Brows({
  expression,
  presentation = "male",
}: {
  expression: ExpressionId;
  presentation?: PresentationId;
}) {
  const width = presentation === "male" ? 3.2 : 2.4;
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
          d={presentation === "male" ? "M79.4 40.8 Q73.4 36.6 66 38.6" : "M79.2 40.4 Q73.4 36.2 66.4 38.2"}
          {...stroke}
        />
      </>
    );
  }
  if (expression === "playful") {
    return (
      <>
        <path
          d={presentation === "male" ? "M79.8 42 Q73.6 38 66 40" : "M79.4 41.6 Q73.6 37.6 66.4 39.6"}
          {...stroke}
        />
        <g transform={MIRROR}>
          <path d={left} {...stroke} />
        </g>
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
  const lip = mixHex(skin, "#9c3931", 0.6);
  const lipDeep = mixHex(lip, "#3a0c0c", 0.42);
  const lipLight = mixHex(skin, "#ffb6a0", 0.5);
  const tongue = "#ee858e";
  const tooth = "#fffdf7";
  const toothLine = { fill: "none", stroke: INK, strokeWidth: "1", strokeLinecap: "round" as const, opacity: 0.45 };

  if (expression === "grin") {
    return (
      <g>
        <path
          d="M52.6 71.6 Q60 74 67.4 71.6 Q66.4 79.6 60 80 Q53.6 79.6 52.6 71.6 Z"
          fill={lipDeep}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M53.8 72.2 Q60 74.2 66.2 72.2 L65.6 75.4 Q60 77.2 54.4 75.4 Z"
          fill={tooth}
          stroke={INK}
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </g>
    );
  }
  if (expression === "laugh") {
    return (
      <g>
        <path
          d="M52 70.8 Q60 73 68 70.8 Q67.2 81 60 81.6 Q52.8 81 52 70.8 Z"
          fill={lipDeep}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M53.4 71.4 Q60 73.4 66.6 71.4 L65.8 75 Q60 76.8 54.2 75 Z"
          fill={tooth}
          stroke={INK}
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path
          d="M56.6 78.4 Q60 76.8 63.4 78.4 Q62.4 80.8 60 80.8 Q57.6 80.8 56.6 78.4 Z"
          fill={tongue}
          stroke={INK}
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </g>
    );
  }
  if (expression === "smirk") {
    return (
      <g>
        <path d="M53 73.6 Q59.6 77 66.8 70.8" {...line} strokeWidth="2.4" />
        <path d="M66.6 69.4 Q68.2 69.8 68.8 71.2" {...line} strokeWidth="1.8" />
      </g>
    );
  }
  if (expression === "shy") {
    return (
      <g>
        <path d="M54.4 72.6 Q57.2 74.8 60 73.2 Q62.8 74.8 65.6 72.6" {...line} strokeWidth="2.3" />
        <ellipse cx="39.4" cy="64.6" rx="5.2" ry="2.9" fill={mixHex(skin, "#ef6c60", 0.5)} opacity="0.4" />
        <ellipse cx="80.6" cy="64.6" rx="5.2" ry="2.9" fill={mixHex(skin, "#ef6c60", 0.5)} opacity="0.4" />
      </g>
    );
  }
  if (expression === "playful") {
    return (
      <g>
        <path
          d="M52.8 71.8 Q60 75 67.2 71.4 Q66.4 78.8 60 79.4 Q53.6 78.8 52.8 71.8 Z"
          fill={lipDeep}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M54 72.3 Q60 75 66 72 L65.2 74.8 Q60 76.8 54.8 74.8 Z"
          fill={tooth}
          stroke={INK}
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path
          d="M58.8 77.8 Q59 81.8 62.2 81.2 Q65.2 80.4 64.2 77 Z"
          fill={tongue}
          stroke={INK}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </g>
    );
  }
  if (expression === "surprised") {
    return (
      <g>
        <ellipse cx="60" cy="74.8" rx="3.4" ry="4.2" fill={lipDeep} stroke={INK} strokeWidth="2.2" />
        <ellipse cx="60" cy="75.8" rx="1.8" ry="2" fill={tongue} opacity="0.75" />
      </g>
    );
  }
  if (expression === "sad") {
    return <path d="M53.6 75.4 Q60 69.8 66.4 75.2" {...line} strokeWidth="2.4" />;
  }
  if (expression === "serious") {
    return <path d="M54 73.2 Q60 72.4 66 73.2" {...line} strokeWidth="2.4" />;
  }
  if (expression === "angry") {
    return (
      <g>
        <path
          d="M53 72.6 Q60 71.4 67 72.6 L66 77.8 Q60 79 54 77.8 Z"
          fill={lipDeep}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M54 73 Q60 72 66 73 L65.4 75.8 Q60 76.8 54.6 75.8 Z"
          fill={tooth}
          stroke={INK}
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path d="M57 72.8 L56.8 75.9 M63 72.8 L63.2 75.9" {...toothLine} />
      </g>
    );
  }
  if (expression === "sleepy") {
    return (
      <g>
        <ellipse cx="60" cy="74.4" rx="2.6" ry="3.4" fill={lipDeep} stroke={INK} strokeWidth="2.2" />
        <path d="M58.6 72.2 Q59.6 71.4 60.8 71.6" fill="none" stroke={lipLight} strokeWidth="1" strokeLinecap="round" opacity="0.5" />
      </g>
    );
  }
  // Soft closed smile, the default look.
  return <path d="M53.4 71.8 Q60 77.6 66.6 71.8" {...line} strokeWidth="2.4" />;
}
