// Flat cartoon face base, ears, nose and glasses for the Pour bartender.
// Clean warm-brown line art with flat colour fills, like the reference art.

import type { ReactNode } from "react";

import type { FaceShapeId, GlassesId } from "@/lib/bartender";

import { mixHex } from "./bartenderHair";

export const INK = "#1a0e09";
const MIRROR = "translate(120 0) scale(-1 1)";
// Glasses are drawn in the shared face box, then moved to the eye line.
const EYE_L = 46.8;
const EYE_R = 73.2;
const EYE_Y = 52.6;
// The wrapper maps the old glasses layout onto the new wider, lower eye line.
const GLASSES_SHIFT = "translate(60 61) scale(1.227) translate(-60 -52.6)";

const FACE_PATHS: Record<FaceShapeId, string> = {
  oval: "M60 21.6 C78.2 21.6 92 33.6 92 52.8 C92 73.2 78.8 90 60 90 C41.2 90 28 73.2 28 52.8 C28 33.6 41.8 21.6 60 21.6 Z",
  round: "M60 21.8 C79.8 21.8 93.6 34 93.6 53.6 C93.6 74 79.8 90.2 60 90.2 C40.2 90.2 26.4 74 26.4 53.6 C26.4 34 40.2 21.8 60 21.8 Z",
  square: "M60 21.6 C77 21.6 89.4 29 90 42.4 L90 62 C90 76.4 82 90 60 90 C38 90 30 76.4 30 62 L30 42.4 C30.6 29 43 21.6 60 21.6 Z",
  heart: "M60 21.4 C80.6 21.4 93.8 32.4 93 50.4 C92.2 68.6 74.6 90 60 90 C45.4 90 27.8 68.6 27 50.4 C26.2 32.4 39.4 21.4 60 21.4 Z",
  long: "M60 20.4 C74.6 20.4 86 34 86 53.4 C86 74 74.6 90.6 60 90.6 C45.4 90.6 34 74 34 53.4 C34 34 45.4 20.4 60 20.4 Z",
  diamond: "M60 21 C70 21 86.2 35.4 90.6 53.8 C85.8 73.6 73 90 60 90 C47 90 34.2 73.6 29.4 53.8 C33.8 35.4 50 21 60 21 Z",
  soft: "M60 21.8 C79 21.8 92 34 92 54 C92 73.6 78 90.2 60 90.2 C42 90.2 28 73.6 28 54 C28 34 41 21.8 60 21.8 Z",
};

export function facePathFor(shape: FaceShapeId): string {
  return FACE_PATHS[shape] ?? FACE_PATHS.oval;
}

/** Round ears, soft face shading, warm cheeks and the small filled button nose. */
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
  const shade = mixHex(skin, "#8a4528", 0.36);
  const warm = mixHex(skin, "#ffe0b8", 0.55);
  const blush = mixHex(skin, "#ee6a5a", 0.55);
  const earLine = mixHex(skin, "#6b351f", 0.6);
  const nose = mixHex(skin, "#8f3f20", 0.46);
  const ear = (
    <>
      <path
        d="M34 57.6 C29.4 55.8 24.6 59.2 24.8 64.6 C25 70.2 29.6 72.8 34.6 71 Z"
        fill={skin}
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M29.6 60.8 C27.8 62.6 28 66.2 30.2 67.8"
        fill="none"
        stroke={earLine}
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.7"
      />
    </>
  );
  return (
    <g>
      {ear}
      <g transform={MIRROR}>{ear}</g>
      <path d={path} fill={skin} />
      <g clipPath={`url(#${clipId})`}>
        {/* Soft shadow on the right side of the face and jaw. */}
        <path
          d="M89 46 C91.6 64 82.4 85.8 62.6 90 C76.6 83.8 84.4 66 85.2 49 Z"
          fill={shade}
          opacity="0.18"
        />
        {/* Soft shadow under the hairline. */}
        <path d="M29 35 C42 26.6 78 26.6 91 35 L91 38.8 C76 31.4 44 31.4 29 38.8 Z" fill={shade} opacity="0.2" />
        {/* Warm light on the forehead and cheeks. */}
        <ellipse cx="48" cy="34.6" rx="13" ry="4.8" fill={warm} opacity="0.26" />
        <ellipse cx="37.6" cy="68.8" rx="5.8" ry="3.4" fill={warm} opacity="0.14" />
        {/* Soft cheek blush. */}
        <ellipse cx="38.2" cy="71.6" rx="6.2" ry="3.5" fill={blush} opacity="0.22" />
        <ellipse cx="81.8" cy="71.6" rx="6.2" ry="3.5" fill={blush} opacity="0.22" />
        {/* Tiny chin light. */}
        <ellipse cx="60" cy="86.6" rx="5" ry="1.6" fill={warm} opacity="0.16" />
      </g>
      <path d={path} fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {/* Small filled heart-shaped button nose, like the reference art. */}
      <path
        d="M60 67.4 C60.9 68.6 63 68.9 63.1 70 C63.2 71.2 61.7 71.6 60 71.6 C58.3 71.6 56.8 71.2 56.9 70 C57 68.9 59.1 68.6 60 67.4 Z"
        fill={nose}
      />
      <path
        d="M58.4 69.9 Q59.1 69.1 60 69.2"
        fill="none"
        stroke={warm}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.55"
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
    <g transform={GLASSES_SHIFT}>
      <GlassesFrontRaw {...props} />
    </g>
  );
}
