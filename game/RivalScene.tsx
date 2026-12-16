// The bar room shared by both bars: the rival's bar at the top, seen across
// the room, and the player's stage at the bottom. The scene is drawn in a 360
// by 126 box so it survives both a tall phone (where the sides crop a little)
// and a short, wide panel (where the top and bottom crop a little). The glass
// sits in the safe middle band.

import { useId, type ReactNode } from "react";

import type { GlassKey, ItemId } from "@/lib/speed-pour";

import { GlassBody, GLASS_SHAPES } from "./art";

/** A small background bottle for the shelves. */
function ShelfBottle({ x, y, width, height, color }: { x: number; y: number; width: number; height: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y - height})`} opacity=".6">
      <rect x={width * 0.3} y="0" width={width * 0.4} height={height * 0.32} rx="1" fill={color} />
      <rect x={width * 0.2} y={height * 0.08} width={width * 0.6} height="2.2" rx="1.1" fill="#141a1e" opacity=".8" />
      <rect x="0" y={height * 0.28} width={width} height={height * 0.72} rx="2.4" fill={color} />
      <rect x="0" y={height * 0.56} width={width} height={height * 0.2} fill="#f0e2c6" opacity=".5" />
    </g>
  );
}

function Shelf({ x, y, width }: { x: number; y: number; width: number }) {
  const palette = ["#7a5a32", "#3e6d63", "#8f4a35", "#4f6382", "#a37a3a", "#5d7d54", "#7d4a62"];
  const bottles = [
    { dx: 7, w: 9, h: 21 },
    { dx: 20, w: 11, h: 26 },
    { dx: 36, w: 8, h: 18 },
    { dx: 49, w: 11, h: 23 },
    { dx: 65, w: 9, h: 19 },
    { dx: 79, w: 10, h: 24 },
    { dx: 93, w: 9, h: 20 },
  ];
  return (
    <g>
      {bottles.map((bottle, index) => (
        <ShelfBottle
          key={bottle.dx}
          x={x + bottle.dx}
          y={y}
          width={bottle.w}
          height={bottle.h}
          color={palette[(index + Math.round(x)) % palette.length]!}
        />
      ))}
      <rect x={x} y={y} width={width} height="3.8" rx="1.4" fill="#5c3c24" />
      <rect x={x} y={y} width={width} height="1" rx=".5" fill="#a9744a" opacity=".55" />
    </g>
  );
}

function Lamp({ x, lamp }: { x: number; lamp: string }) {
  return (
    <g>
      <line x1={x} y1="0" x2={x} y2="7" stroke="#0a1116" strokeWidth="1.6" />
      <ellipse cx={x} cy="25" rx="34" ry="17" fill={`url(#${lamp})`} />
      <path d={`M${x - 9} 7 H${x + 9} L${x + 13.5} 17 H${x - 13.5} Z`} fill="#b8843f" />
      <path d={`M${x - 7} 8 H${x + 7} L${x + 9} 11.5 H${x - 9} Z`} fill="#e2b466" opacity=".7" />
      <ellipse cx={x} cy="17.4" rx="13" ry="2.5" fill="#ffe4ad" opacity=".9" />
    </g>
  );
}

/**
 * The bar background: wall, light glow, bottle shelves, lamps, counter props
 * and the counter. Children are drawn before the counter, so a glass on the
 * counter sits behind its front edge.
 */
export function BarBackdrop({ children }: { children?: ReactNode }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const wall = `sp-bar-wall-${uid}`;
  const glow = `sp-bar-glow-${uid}`;
  const lamp = `sp-bar-lamp-${uid}`;
  const wood = `sp-bar-wood-${uid}`;
  const woodfront = `sp-bar-woodfront-${uid}`;
  return (
    <>
      <defs>
        <linearGradient id={wall} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b323f" />
          <stop offset=".6" stopColor="#122531" />
          <stop offset="1" stopColor="#0b161f" />
        </linearGradient>
        <radialGradient id={glow} cx="50%" cy="0%" r="78%">
          <stop offset="0" stopColor="#ffcf8a" stopOpacity=".32" />
          <stop offset=".55" stopColor="#ffb35c" stopOpacity=".09" />
          <stop offset="1" stopColor="#ffb35c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={lamp} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffd28a" stopOpacity=".42" />
          <stop offset="1" stopColor="#ffd28a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={wood} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#96633a" />
          <stop offset=".4" stopColor="#6f4628" />
          <stop offset="1" stopColor="#4b2d1a" />
        </linearGradient>
        <linearGradient id={woodfront} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b2417" />
          <stop offset="1" stopColor="#1c110b" />
        </linearGradient>
      </defs>

      <rect width="360" height="126" fill={`url(#${wall})`} />
      <rect width="360" height="106" fill={`url(#${glow})`} />

      {/* Wall panel joins */}
      <g stroke="#ffffff" strokeOpacity=".04" strokeWidth="1">
        {[24, 60, 96, 132, 168, 204, 240, 276, 312, 348].map((x) => (
          <line key={x} x1={x} y1="0" x2={x} y2="96" />
        ))}
      </g>

      {/* Bottle shelves */}
      <Shelf x={2} y={52} width={104} />
      <Shelf x={254} y={52} width={104} />

      <Lamp x={92} lamp={lamp} />
      <Lamp x={208} lamp={lamp} />

      {/* Counter props on the left */}
      <g>
        <rect x="22" y="79" width="12" height="17" rx="2.2" fill="#b9c3ca" />
        <rect x="24.4" y="72.5" width="7.2" height="7" rx="1.7" fill="#d9dfe4" />
        <rect x="24.4" y="81" width="2.2" height="12.5" rx="1.1" fill="#ffffff" opacity=".5" />
        <path d="M58 88 H69 L66.8 96 H60.2 Z" fill="#d7dee3" opacity=".85" />
        <rect x="61.2" y="84.4" width="4.6" height="4.4" rx="1.1" fill="#c3ccd3" />
        <rect x="82" y="81" width="8.5" height="15" rx="2" fill="#7a5230" opacity=".9" />
        <rect x="84.4" y="75" width="3.8" height="7" rx="1" fill="#7a5230" opacity=".9" />
        <rect x="83.6" y="73" width="5.6" height="3.4" rx="1.3" fill="#181a1d" />
      </g>

      {children}

      {/* The counter */}
      <rect x="0" y="96" width="360" height="8" fill={`url(#${wood})`} />
      <rect x="0" y="96" width="360" height="1.4" fill="#e0a568" opacity=".55" />
      <rect x="0" y="104" width="360" height="22" fill={`url(#${woodfront})`} />
      <g stroke="#000000" strokeOpacity=".28" strokeWidth="1">
        {[60, 180, 300].map((x) => (
          <line key={x} x1={x} y1="104" x2={x} y2="126" />
        ))}
      </g>
      <rect x="0" y="104" width="360" height="1.8" fill="#000000" opacity=".28" />
    </>
  );
}

/**
 * The view across the bar: the shared bar background, with only the rival's
 * glass on the counter.
 */
export function RivalScene({
  glass,
  layers,
  total,
  garnishes = [],
  dumped,
}: {
  glass: GlassKey;
  /** Colours from the bottom of the rival's glass up. */
  layers: string[];
  total: number;
  /** Garnishes in the rival's drink. */
  garnishes?: ItemId[];
  /** The rival just ruined a glass. */
  dumped: boolean;
}) {
  const shape = GLASS_SHAPES[glass];
  const glassHeights: Record<GlassKey, number> = { shot: 26, rocks: 31, highball: 37, tall: 42, jug: 48 };
  const gh = glassHeights[glass];
  const gw = gh * shape.aspect;
  const cx = 180;
  const gx = cx - gw / 2;
  const gy = 96 - gh;
  return (
    <svg
      viewBox="0 0 360 126"
      preserveAspectRatio="xMidYMid slice"
      className={`sp-rival-svg${dumped ? " is-dumped" : ""}`}
      aria-hidden="true"
    >
      <BarBackdrop>
        {/* Bar mat and the rival's glass */}
        <ellipse cx={cx} cy="96.5" rx={gw / 2 + 4} ry="3.2" fill="#000000" opacity=".38" />
        <svg
          x={gx}
          y={gy}
          width={gw}
          height={gh}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{ overflow: "visible" }}
        >
          <GlassBody glass={glass} layers={layers} total={total} garnishes={garnishes} />
        </svg>

        {/* A splash ring on a fumble */}
        {dumped ? (
          <g className="sp-rival-splash">
            <circle cx={cx} cy={gy + 2} r="8" fill="none" stroke="#ffd3a8" strokeWidth="1.8" opacity=".85" />
            <circle cx={cx - 11} cy={gy - 2} r="1.8" fill="#ffd3a8" />
            <circle cx={cx + 10} cy={gy - 4} r="1.4" fill="#ffd3a8" />
          </g>
        ) : null}
      </BarBackdrop>
    </svg>
  );
}
