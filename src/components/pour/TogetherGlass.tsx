import { useId } from "react";

import { glassById, liquidClipPath, type GlassId } from "@/lib/glasses";
import type { TogetherIngredient } from "@/lib/together";
import { BarBackdrop } from "../../../game/RivalScene";
import { GlassOutline, glassStyle } from "./GlassShape";

function glassIdFor(name: string | undefined): GlassId {
  const wanted = name ?? "";
  if (/jug|dispenser/i.test(wanted)) return "dispenser";
  if (/coupe|martini|cocktail/i.test(wanted)) return "coupe";
  if (/shot/i.test(wanted)) return "rocks";
  if (/rocks|lowball|old/i.test(wanted)) return "rocks";
  if (/tall/i.test(wanted)) return "tall";
  return "highball";
}

/** A small glass that fills as its player taps, set on the Speed Pour bar. */
export function LiveGlass({
  glass,
  picks,
  total = 4,
  name,
  note,
  active,
  onEmpty,
  emptyDisabled = false,
}: {
  glass: string;
  picks: TogetherIngredient[];
  /** How many pours fill this glass. */
  total?: number | undefined;
  name: string;
  note: string;
  active: boolean;
  /** When set, the glass holds a small button that pours it out. */
  onEmpty?: (() => void) | undefined;
  emptyDisabled?: boolean | undefined;
}) {
  const id = glassIdFor(glass);
  const shape = glassById(id);
  const fill = Math.min(100, (picks.length / Math.max(1, total)) * 100);
  // Each glass needs its own clip, because both glasses show different bowls.
  const clipId = `together-liquid-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const liquidClip = liquidClipPath(shape);
  return (
    <figure className={active ? "together-glass-card active" : "together-glass-card"}>
      <div className="together-bar-stage">
        <svg
          className="together-bar-bg"
          viewBox="0 0 360 126"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <BarBackdrop />
        </svg>
        <span className="together-bar-who">
          <i aria-hidden="true" />
          {name}
        </span>
        <span className="together-bar-note">{note}</span>
        {onEmpty ? (
          <button
            type="button"
            className="together-glass-empty"
            onClick={onEmpty}
            disabled={emptyDisabled}
            title="Serve early. An incomplete glass is an underpour and costs time and points."
            aria-label="Serve early"
          >
            <span aria-hidden="true">↺</span> Serve early
          </button>
        ) : null}
        <div className="together-glass-box">
          <div className="together-glass" style={{ aspectRatio: shape.aspect, ...glassStyle(shape) }}>
            <svg className="together-liquid-clip" width="0" height="0" aria-hidden="true">
              <defs>
                <clipPath id={clipId} clipPathUnits="objectBoundingBox">
                  <path d={liquidClip} transform="scale(0.01)" />
                </clipPath>
              </defs>
            </svg>
            {/* The real bowl path clips the liquid, so its sides stay round. */}
            <div
              className="together-liquid"
              style={{
                top: `${shape.rim}%`,
                height: `${shape.floor - shape.rim}%`,
                clipPath: `url(#${clipId})`,
              }}
            >
              <div className="together-pour" style={{ height: `${fill}%` }}>
                {/* The first pick is the bottom layer, so the glass builds in order. */}
                {picks.map((pick, index) => (
                  <span key={`${pick.name}-${index}`} style={{ background: pick.color }} />
                ))}
              </div>
            </div>
            <GlassOutline glass={id} part="line" className="together-outline" />
          </div>
        </div>
      </div>
      <figcaption>
        <strong>{name}</strong>
        <small>{note}</small>
      </figcaption>
    </figure>
  );
}
