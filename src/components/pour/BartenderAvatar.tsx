// Shared portrait renderer for the creator, profile and community cards.
import { useId } from "react";

import {
  backdropColorFor,
  eyeColorFor,
  flairById,
  hairColorFor,
  loadBartenderLook,
  outfitById,
  skinColorFor,
  type BartenderLook,
} from "@/lib/bartender";

import { FacialHairFront, FlairBack, FlairFront } from "./bartenderCostume";
import { faceGeometry } from "./faceGeometry";
import { Tailored } from "./Illustration";
import { Salon as Hair } from "./Salon";
import { StudioFace } from "./StudioArt";
import { GlassesFront, INK } from "./bartenderFace";
import { mixHex } from "./bartenderHair";

export type BartenderFrame = "portrait" | "badge" | "bust" | "outfit" | "flair";

const FRAME_VIEWBOX: Record<BartenderFrame, string> = {
  portrait: "0 0 120 120",
  badge: "0 0 120 120",
  bust: "0 -4 120 120",
  outfit: "0 29 120 120",
  flair: "4 -2 112 112",
};

function Bust({ skin }: { skin: string }) {
  return (
    <g>
      <path
        d="M47 80V94 Q47 97 43 98 L31 102 Q20 105 20 119V153H100V119Q100 105 89 102 L77 98 Q73 97 73 94 V80Z"
        stroke={INK}
        strokeWidth="2.4"
        fill={skin}
      />
      <path d="M48 83V93 Q60 102 72 93V83" fill={mixHex(skin, "#692015", 0.24)} />
    </g>
  );
}
export function BartenderAvatar({
  look,
  size = 40,
  className,
  plain = false,
  variant,
  uniform = false,
  hideHair = false,
  hideOutfit = false,
  hideAccessories = false,
}: {
  uniform?: boolean;
  hideHair?: boolean;
  hideOutfit?: boolean;
  hideAccessories?: boolean;
  look?: BartenderLook | undefined;
  size?: number;
  className?: string | undefined;
  /** Draw the bare-shoulder bust on a transparent background. */
  plain?: boolean | undefined;
  /** Choose the picture: round profile badge, plain bust, outfit bust or flair bust. */
  variant?: BartenderFrame | undefined;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const clipId = `ba-clip-${uid}`;
  const current = look ?? loadBartenderLook();
  const frame: BartenderFrame = variant ?? (plain ? "bust" : "badge");
  const skin = skinColorFor(current);
  const backdrop = backdropColorFor(current);
  const hairColor = hairColorFor(current);
  const eyeColor = eyeColorFor(current);
  const outfit = outfitById(current.outfit);
  const flair = flairById(current.flair);
  const showFlair = !hideAccessories && ["badge", "portrait", "flair"].includes(frame);
  const round = frame === "portrait" || frame === "badge";
  const facialHair = current.presentation === "female" ? "none" : current.facialHair;
  const clothed = !hideOutfit && (uniform || (frame !== "bust" && frame !== "flair"));
  const art = (
    <>
      {showFlair && <FlairBack flair={current.flair} />}
      {!hideHair && <Hair look={current} back />}
      {clothed ? <Tailored look={current} outfit={outfit} /> : <Bust skin={skin} />}
      <StudioFace look={current} />
      {facialHair !== "none" && <FacialHairFront look={current} />}
      {!hideHair && <Hair look={current} back={false} />}
      {!hideAccessories && !(current.flair === "shades" && showFlair) && (
        <g transform="translate(0 2.41)">
          <GlassesFront style={current.glasses} accent={outfit.accentColor} />
        </g>
      )}
      {showFlair && (
        <FlairFront flair={current.flair} templeWidth={faceGeometry(current).templeWidth} />
      )}
    </>
  );
  const title =
    current.flair !== "none" && showFlair ? `${outfit.name}, ${flair.name}` : outfit.name;

  return (
    <svg
      viewBox={FRAME_VIEWBOX[frame]}
      width={size}
      height={size}
      className={`pf-badge ba-badge${className ? ` ${className}` : ""}`}
      aria-hidden="true"
      focusable="false"
      data-bartender-frame={frame}
      data-bartender-presentation={current.presentation}
      data-bartender-face={current.face}
      data-bartender-skin-tone={current.skinTone}
      data-bartender-skin-color={skin}
      data-bartender-backdrop-tone={current.backdropTone}
      data-bartender-backdrop-color={backdrop}
      data-bartender-hair={current.hair}
      data-bartender-hair-tone={current.hairTone}
      data-bartender-hair-color={hairColor}
      data-bartender-eyes={current.eyes}
      data-bartender-eye-tone={current.eyeTone}
      data-bartender-eye-color={eyeColor}
      data-bartender-expression={current.expression}
      data-bartender-glasses={current.glasses}
      data-bartender-facial-hair={facialHair}
      data-bartender-outfit={current.outfit}
      data-bartender-flair={current.flair}
    >
      <defs>
        <radialGradient id={clipId + "-glow"} cx=".49" cy=".24" r=".8">
          <stop stopColor="#edf3ff" stopOpacity=".75" />
          <stop offset=".76" stopColor="#e7f4ff" stopOpacity=".55" />
          <stop offset="1" stopColor="#eaf1ff" stopOpacity=".59" />
        </radialGradient>
        <clipPath id={clipId}>
          <circle cx="60" cy="60" r="60" />
        </clipPath>
      </defs>
      {round ? (
        <g clipPath={"url(#" + clipId + ")"}>
          <circle cx="60" cy="60" r="60" fill={backdrop} />
          <circle cx="60" cy="60" r="60" fill={"url(#" + clipId + "-glow)"} />
          {/* Keep crown clearance and the uniform inside the same crop at all sizes. */}
          <g transform="translate(60 4.1) scale(.897) translate(-60 0)">{art}</g>
        </g>
      ) : (
        art
      )}
      <title>{title}</title>
    </svg>
  );
}
