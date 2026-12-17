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
import { Tailored } from "./Illustration";
import { Salon as Hair } from "./Salon";
import { StudioFace } from "./StudioArt";
import { GlassesFront, INK } from "./bartenderFace";
import { hairPalette, mixHex } from "./bartenderHair";

export type BartenderFrame = "portrait" | "badge" | "bust" | "outfit" | "flair";

const FRAME_VIEWBOX: Record<BartenderFrame, string> = {
  portrait: "0 0 120 156",
  badge: "0 0 120 120",
  bust: "0 -4 120 120",
  outfit: "0 29 120 120",
  flair: "4 -2 112 112",
};

function Bust({ skin }: { skin: string }) {
  return (
    <g>
      <path
        d="M47 80V94 Q47 97 43 98 L31 102 Q22 105 22 114 Q60 120 98 114 Q98 105 89 102 L77 98 Q73 97 73 94 V80Z"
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
  const hairTones = hairPalette(hairColorFor(current));
  const eyeColor = eyeColorFor(current);
  const outfit = outfitById(current.outfit);
  const flair = flairById(current.flair);
  const showFlair = !hideAccessories && ["badge", "portrait", "flair"].includes(frame);
  const full = frame === "portrait";
  const clothed = !hideOutfit && (uniform || (frame !== "bust" && frame !== "flair"));
  const turned = !hideHair && current.hair === "elegant-updo";
  const eyePose = turned
    ? "translate(66.65 0) scale(.83 1) translate(-60 0)"
    : current.presentation === "male"
      ? "translate(0 -2.4)"
      : undefined;
  const art = (
    <>
      {showFlair && <FlairBack flair={current.flair} />}
      {!hideHair && <Hair look={current} back />}
      {clothed ? (
        <>
          {outfit.id !== "tuxedo" && (
            <path d="M51.7 77V101L60 108L68.3 101V77Z" fill={skin} stroke={INK} strokeWidth="1.2" />
          )}
          <Tailored look={current} outfit={outfit} />
          {outfit.id !== "tuxedo" && (
            <path
              d="M52.4 79V90C54 92 58 94 60 94 Q63 94 67.6 90V79Z"
              fill={mixHex(skin, "#85220f", 0.44)}
            />
          )}
        </>
      ) : (
        <Bust skin={skin} />
      )}
      <StudioFace look={current} turned={turned} />
      <g transform={turned ? "translate(68.5 0) scale(.8 1) translate(-60 0)" : undefined}>
        <g
          transform={
            ["handlebar", "walrus", "pencil"].includes(current.facialHair)
              ? "translate(60 72) scale(.8 .58) translate(-60 -68)"
              : current.facialHair === "moustache"
                ? "translate(60 72.5) scale(.87 .58) translate(-60 -72.6)"
                : undefined
          }
        >
          <FacialHairFront style={current.facialHair} hair={hairTones} />
        </g>
      </g>
      {turned &&
        !hideAccessories &&
        current.glasses !== "none" &&
        current.glasses !== "monocle" &&
        !(current.flair === "shades" && showFlair) && (
          <path d="M32 57Q37 61 42.8 59.8" stroke={INK} strokeWidth="2.2" fill="none" />
        )}
      {!hideHair && <Hair look={current} back={false} />}
      {!hideAccessories && !(current.flair === "shades" && showFlair) && (
        <g transform={eyePose}>
          <GlassesFront style={current.glasses} accent={outfit.accentColor} />
        </g>
      )}
      {showFlair && (
        <g transform={current.flair === "shades" ? eyePose : undefined}>
          <FlairFront flair={current.flair} />
        </g>
      )}
    </>
  );
  const title =
    current.flair !== "none" && showFlair ? `${outfit.name}, ${flair.name}` : outfit.name;

  return (
    <svg
      viewBox={FRAME_VIEWBOX[frame]}
      width={size}
      height={full ? size * 1.3 : size}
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
      data-bartender-hair-color={hairColorFor(current)}
      data-bartender-eyes={current.eyes}
      data-bartender-eye-tone={current.eyeTone}
      data-bartender-eye-color={eyeColor}
      data-bartender-expression={current.expression}
      data-bartender-glasses={current.glasses}
      data-bartender-facial-hair={current.facialHair}
      data-bartender-outfit={current.outfit}
      data-bartender-flair={current.flair}
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="60" cy="60" r="60" />
        </clipPath>
      </defs>
      {(full || frame === "badge") && <circle cx="60" cy="60" r="60" fill={backdrop} />}
      <g clipPath={frame === "badge" ? "url(#" + clipId + ")" : undefined}>{art}</g>
      <title>{title}</title>
    </svg>
  );
}
