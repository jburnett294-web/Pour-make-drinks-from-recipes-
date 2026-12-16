// Flat cartoon face base, ears, nose and glasses for the Pour bartender.
// Clean warm-brown line art with flat colour fills, like the reference art.

import type { ReactNode } from "react";

import type { FaceShapeId, GlassesId } from "@/lib/bartender";

import { mixHex } from "./bartenderHair";

export const INK = "#3b2418";
const MIRROR = "translate(120 0) scale(-1 1)";
const EYE_L = 46.8;
const EYE_R = 73.2;
const EYE_Y = 52.6;

const FACE_PATHS: Record<FaceShapeId, string> = {
  oval: "M60 22 C77 22 90 33 90 51 C90 68 77 86 60 86 C43 86 30 68 30 51 C30 33 43 22 60 22 Z",
  round: "M60 22 C78 22 91 35 91 53 C91 71 78 86.5 60 86.5 C42 86.5 29 71 29 53 C29 35 42 22 60 22 Z",
  square: "M60 22 C76 22 88 29 88.6 42 L88.6 62 C88.6 78 76 87 60 87 C44 87 31.4 78 31.4 62 L31.4 42 C32 29 44 22 60 22 Z",
  heart: "M60 22 C78 22 91 33 91 50 C91 68 75 87 60 87 C45 87 29 68 29 50 C29 33 42 22 60 22 Z",
  long: "M60 20 C73 20 83 32 83 50 C83 69 73 87 60 87 C47 87 37 69 37 50 C37 32 47 20 60 20 Z",
  diamond: "M60 21 C68 21 84 34 88 52 C82 69 70 87 60 87 C50 87 38 69 32 52 C36 34 52 21 60 21 Z",
  soft: "M60 22 C78 22 89 35 89 53 C89 71 76 87 60 87 C44 87 31 71 31 53 C31 35 42 22 60 22 Z",
};

export function facePathFor(shape: FaceShapeId): string {
  return FACE_PATHS[shape] ?? FACE_PATHS.oval;
}

/** Ears, flat face fill with soft shading, blush and a small button nose. */
export function FaceLayer({
  shape,
  skin,
  clipId,
}: {
  shape: FaceShapeId;
  skin: string;
  clipId: string;
}) {
  const path = facePathFor(shape);
  const shade = mixHex(skin, "#8a4528", 0.34);
  const blush = mixHex(skin, "#ef6c60", 0.5);
  const nose = mixHex(skin, "#6b351f", 0.55);
  const ear = (
    <>
      <path
        d="M33.6 56 C29.8 55 27.4 57.6 27.6 61.2 C27.8 65 30.6 67 34 66 Z"
        fill={skin}
        stroke={INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M30.8 59.2 C29.6 60 29.5 62.2 30.7 63.4"
        fill="none"
        stroke={nose}
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.5"
      />
    </>
  );
  return (
    <g>
      {ear}
      <g transform={MIRROR}>{ear}</g>
      <path d={path} fill={skin} />
      <g clipPath={`url(#${clipId})`}>
        {/* Very soft shadow on the right jaw. */}
        <path
          d="M86.6 46 C89.2 62 79.4 83 61.8 86.5 C73.6 81 82 64.6 82.4 48 Z"
          fill={shade}
          opacity="0.16"
        />
        {/* Cheek blush. */}
        <ellipse cx="39.4" cy="64.6" rx="4.6" ry="2.5" fill={blush} opacity="0.28" />
        <ellipse cx="80.6" cy="64.6" rx="4.6" ry="2.5" fill={blush} opacity="0.28" />
      </g>
      <path d={path} fill="none" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      {/* Tiny soft nose. */}
      <path
        d="M59.2 61.6 C58.8 63.6 59.8 64.8 61.4 64.2"
        fill="none"
        stroke={nose}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </g>
  );
}

function starPoints(cx: number, cy: number, outer: number, inner: number): string {
  const points: string[] = [];
  for (let index = 0; index < 10; index += 1) {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (index * Math.PI) / 5;
    points.push(`${(cx + Math.cos(angle) * radius).toFixed(2)} ${(cy + Math.sin(angle) * radius).toFixed(2)}`);
  }
  return points.join(" L");
}

function heartPath(cx: number, cy: number, s: number): string {
  return `M${cx} ${cy + s} C${cx - s * 1.35} ${cy + s * 0.1} ${cx - s * 1.15} ${cy - s} ${cx - s * 0.45} ${cy - s} C${cx - s * 0.12} ${cy - s} ${cx} ${cy - s * 0.68} ${cx} ${cy - s * 0.5} C${cx} ${cy - s * 0.68} ${cx + s * 0.12} ${cy - s} ${cx + s * 0.45} ${cy - s} C${cx + s * 1.15} ${cy - s} ${cx + s * 1.35} ${cy + s * 0.1} ${cx} ${cy + s} Z`;
}

const LENS = {
  fill: "#ffffff",
  fillOpacity: 0.16,
  stroke: INK,
  strokeWidth: 2.3,
  strokeLinejoin: "round" as const,
  strokeLinecap: "round" as const,
};

function GlassesFrontRaw({
  style,
  accent = "#f4c14f",
}: {
  style: GlassesId;
  accent?: string;
}) {
  if (style === "none") return null;

  const bridge = (
    <path d="M56.9 51.8 Q60 48.8 63.1 51.8" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
  );
  const temples = (
    <>
      <path d="M38.2 51.8 L31.6 53.4" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
      <path d="M81.8 51.8 L88.4 53.4" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
    </>
  );
  const paired = (lens: ReactNode) => (
    <>
      {lens}
      <g transform={MIRROR}>{lens}</g>
    </>
  );
  // Same upper-left light on both lenses.
  const glints = (rx = EYE_L, rxx = EYE_R, y = EYE_Y) => (
    <>
      {[rx, rxx].map((cx) => (
        <g key={cx} opacity="0.7">
          <path
            d={`M${cx - 5.8} ${y + 1.4} L${cx - 3.2} ${y - 2.4}`}
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d={`M${cx - 4.6} ${y + 4} L${cx - 3} ${y + 1.8}`}
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>
      ))}
    </>
  );

  if (style === "round") {
    return (
      <g>
        {paired(<circle cx={EYE_L} cy={EYE_Y} r="9.6" {...LENS} />)}
        {bridge}
        {temples}
        {glints()}
      </g>
    );
  }
  if (style === "oval") {
    return (
      <g>
        {paired(<ellipse cx={EYE_L} cy={EYE_Y} rx="9.4" ry="8.1" {...LENS} />)}
        {bridge}
        {temples}
        {glints()}
      </g>
    );
  }
  if (style === "square") {
    return (
      <g>
        {paired(<rect x="37.8" y="43.8" width="19.4" height="19.4" rx="5.2" {...LENS} />)}
        {bridge}
        {temples}
        {glints()}
      </g>
    );
  }
  if (style === "rectangular") {
    return (
      <g>
        {paired(<rect x="37.8" y="45.6" width="19.6" height="15.6" rx="3.2" {...LENS} />)}
        {bridge}
        {temples}
        {glints(EYE_L, EYE_R, EYE_Y + 0.6)}
      </g>
    );
  }
  if (style === "cateye") {
    const frame = (
      <g>
        <path
          d="M37.4 46.8 C40.8 44.4 48 44.6 56.4 45.6 Q57.2 53 51.4 58.6 Q44.6 61.4 39.8 55.6 Q37 51.4 37.4 46.8 Z"
          {...LENS}
        />
        <path d="M37.6 47 L34.2 44.4" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      </g>
    );
    return (
      <g>
        {paired(frame)}
        {bridge}
        {temples}
        {glints(EYE_L, EYE_R, EYE_Y + 0.6)}
      </g>
    );
  }
  if (style === "aviator") {
    const lens = (
      <path
        d="M38.6 46.2 Q47.5 43.8 56.6 46.2 Q56.6 53.8 51 59 Q44.8 61.6 41 56.4 Q37.8 51.4 38.6 46.2 Z"
        fill="#f2bd52"
        fillOpacity="0.24"
        stroke={INK}
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
    );
    return (
      <g>
        {paired(lens)}
        <path d="M56.4 49.2 Q60 46.4 63.6 49.2 M56.8 52 Q60 49.6 63.2 52" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        <path d="M38.8 48 Q47.5 45.8 56.4 48" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
        {temples}
      </g>
    );
  }
  if (style === "browline") {
    const lens = (
      <g>
        <path
          d="M38.6 47 Q38.6 61 47.5 61.4 Q56.4 61 56.4 47"
          fill="#ffffff"
          fillOpacity="0.14"
          stroke={INK}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M37.6 46.6 L57.2 46.6" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
      </g>
    );
    return (
      <g>
        {paired(lens)}
        {bridge}
        {temples}
        {glints(EYE_L, EYE_R, EYE_Y + 1)}
      </g>
    );
  }
  if (style === "half-rim") {
    const lens = (
      <g>
        <path
          d="M38.4 52 V49 Q38.6 45.2 42.6 45 H52.4 Q56.4 45.2 56.6 49 V52"
          fill="none"
          stroke={INK}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M39.4 53 Q40.4 60.2 47.5 60.6 Q54.6 60.2 55.6 53"
          fill="none"
          stroke={INK}
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.6"
        />
      </g>
    );
    return (
      <g>
        {paired(lens)}
        {bridge}
        {temples}
      </g>
    );
  }
  if (style === "star") {
    const lens = (
      <path
        d={`M${starPoints(EYE_L, EYE_Y, 10.4, 5.4)} Z`}
        fill="#ffffff"
        fillOpacity="0.16"
        stroke={INK}
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
    );
    return (
      <g>
        {paired(lens)}
        {bridge}
        {temples}
      </g>
    );
  }
  if (style === "heart") {
    const lens = (
      <path
        d={heartPath(EYE_L, EYE_Y + 0.6, 9.4)}
        fill="#ffffff"
        fillOpacity="0.16"
        stroke={INK}
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
    );
    return (
      <g>
        {paired(lens)}
        <path d="M56.8 50.4 Q60 47.8 63.2 50.4" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
        <path d="M38.2 49.8 L32.4 52.8 M81.8 49.8 L87.6 52.8" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
      </g>
    );
  }
  if (style === "tiny") {
    return (
      <g>
        {paired(
          <ellipse cx={EYE_L} cy={EYE_Y + 0.4} rx="5" ry="4.2" fill="#ffffff" fillOpacity="0.18" stroke={INK} strokeWidth="2.2" />,
        )}
        <path d="M52.6 52.4 Q60 49.2 67.4 52.4" fill="none" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
        <path d="M42.4 53.4 L33 54 M77.6 53.4 L87 54" fill="none" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
      </g>
    );
  }
  if (style === "monocle") {
    return (
      <g>
        <circle cx={EYE_R} cy={EYE_Y} r="10.4" fill="#ffffff" fillOpacity="0.16" stroke={INK} strokeWidth="2.6" />
        <circle cx={EYE_R} cy={EYE_Y} r="8.6" fill="none" stroke={accent} strokeWidth="1.4" opacity="0.9" />
        <path d="M77 50.2 L79.6 46.4" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
        <path
          d="M82.8 57.8 Q88 66 85.4 77.6"
          fill="none"
          stroke={accent}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeDasharray="2.4 2.6"
        />
        <circle cx="84.8" cy="79.2" r="2" fill={accent} stroke={INK} strokeWidth="1.4" />
      </g>
    );
  }
  if (style === "rimless") {
    const rim = { ...LENS, stroke: "rgba(255,255,255,0.72)", strokeWidth: 1.3, fillOpacity: 0.2 };
    return (
      <g>
        {paired(<ellipse cx={EYE_L} cy={EYE_Y} rx="9.2" ry="7.8" {...rim} />)}
        <path d="M56.8 51.8 Q60 50 63.2 51.8" fill="none" stroke="rgba(255,255,255,0.72)" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M38.4 52.6 L32 53.8 M81.6 52.6 L88 53.8" fill="none" stroke="rgba(255,255,255,0.72)" strokeWidth="1.5" strokeLinecap="round" />
        {glints()}
      </g>
    );
  }
  return null;
}

/** Glasses drawn around the eye positions. */
export function GlassesFront(props: { style: GlassesId; accent?: string }) {
  if (props.style === "none") return null;
  return (
    <g transform="translate(60 52.6) scale(1.03) translate(-60 -53.6)">
      <GlassesFrontRaw {...props} />
    </g>
  );
}
