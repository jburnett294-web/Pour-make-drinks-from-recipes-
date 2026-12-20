import { GlassArt } from "./GlassArt";
import type { CSSProperties } from "react";

import { glassById, type Glass, type GlassId } from "@/lib/glasses";

/** A closed glass shape, such as the bowl, the stem or the foot. */
const isBody = (d: string) => d.trim().endsWith("Z");

/**
 * The lines of a standard glass. The body is a flat tint, so the glass reads
 * like a solid drawing, not a glowing tube. The drink is drawn by the page.
 */
export function GlassOutline({
  glass,
  className,
  part = "all",
}: {
  glass: GlassId;
  className?: string;
  part?: "all" | "body" | "line";
}) {
  const shape = glassById(glass);
  return (
    <svg
      className={className ?? "glass-outline"}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {part !== "line"
        ? shape.outline.filter(isBody).map((d, index) => (
            <path key={`body-${index}`} className="glass-body" d={d} />
          ))
        : null}
      {part !== "body"
        ? shape.outline.map((d, index) => <path key={`line-${index}`} className="glass-line" d={d} />)
        : null}
      {part !== "body" && <GlassArt glass={shape} />}
    </svg>
  );
}

/** A small glass for a button or a list row. It keeps the shape's own aspect. */
export function GlassIcon({ glass, size = 18 }: { glass: GlassId; size?: number }) {
  const shape = glassById(glass);
  return (
    <svg
      className="glass-icon"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      width={size * shape.aspect}
      height={size}
      aria-hidden="true"
    >
      {shape.outline.map((d, index) => (
        <path key={index} d={d} />
      ))}
    </svg>
  );
}

/** The CSS values a page needs to clip and size a glass. */
export function glassStyle(glass: Glass): CSSProperties {
  return {
    "--glass-aspect": glass.aspect,
    "--glass-rim": `${glass.rim}%`,
    "--glass-floor": `${glass.floor}%`,
    "--glass-clip": glass.clipCss,
  } as CSSProperties;
}
