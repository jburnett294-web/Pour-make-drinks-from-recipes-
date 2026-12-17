// The custom Pour bartender, drawn as a clean flat cartoon portrait:
// soft round shapes, warm dark line art, flat colours and simple shading.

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

import { FacialHairFront, FlairBack, FlairFront, OutfitLayer } from "./bartenderCostume";
import { Brows, Eyes, Mouth } from "./bartenderEyes";
import { FaceLayer, GlassesFront, INK, facePathFor } from "./bartenderFace";
import { HairBack, HairFront, hairPalette, mixHex } from "./bartenderHair";

export type BartenderFrame = "badge" | "bust" | "outfit" | "flair";

const FRAME_VIEWBOX: Record<BartenderFrame, string> = {
  badge: "0 0 120 120",
  bust: "0 -5 120 120",
  outfit: "2 8 116 116",
  flair: "4 -2 112 112",
};

function Neck({ skin }: { skin: string }) {
  const shade = mixHex(skin, "#7b3a25", 0.38);
  return (
    <g>
      <path
        d="M50.8 81 L50.8 94.2 C50.8 97.6 55.2 99.4 60 99.4 C64.8 99.4 69.2 97.6 69.2 94.2 L69.2 81 Z"
        fill={skin}
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M51 83 C55 90 65 90 69 83 L69 91.2 Q60 95.2 51 91.2 Z"
        fill={shade}
        opacity="0.32"
      />
    </g>
  );
}

/** Bare-shoulder bust used by the option preview cards. */
function Bust({ skin }: { skin: string }) {
  const shade = mixHex(skin, "#7b3a25", 0.34);
  const light = mixHex(skin, "#ffe0bb", 0.5);
  return (
    <g>
      <path
        d="M10 122 C12 109 26 100.6 44.4 96.8 C49.2 95.4 52.6 93.6 54.6 91.6 L65.4 91.6 C67.4 93.6 70.8 95.4 75.6 96.8 C94 100.6 108 109 110 122 Z"
        fill={skin}
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Soft shade under the neck. */}
      <path
        d="M54.6 92 C56.8 96.4 63.2 96.4 65.4 92 L65.4 95.2 Q60 98.4 54.6 95.2 Z"
        fill={shade}
        opacity="0.26"
      />
      {/* Collarbones. */}
      <path
        d="M42.4 106.8 Q50.8 105 56.4 101.2 M77.6 106.8 Q69.2 105 63.6 101.2"
        fill="none"
        stroke={shade}
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.42"
      />
      <path
        d="M26.6 106.4 Q33.4 102.8 41 101.6"
        fill="none"
        stroke={light}
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.5"
      />
    </g>
  );
}

export function BartenderAvatar({
  look,
  size = 40,
  className,
  plain = false,
  variant,
}: {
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
  const faceClipId = `ba-face-${uid}`;
  const current = look ?? loadBartenderLook();
  const frame: BartenderFrame = variant ?? (plain ? "bust" : "badge");
  const skin = skinColorFor(current);
  const backdrop = backdropColorFor(current);
  const hairTones = hairPalette(hairColorFor(current));
  const eyeColor = eyeColorFor(current);
  const outfit = outfitById(current.outfit);
  const flair = flairById(current.flair);
  const showFlair = frame === "badge" || frame === "flair";

  const face = (
    <>
      <FaceLayer shape={current.face} skin={skin} clipId={faceClipId} />
      <Brows expression={current.expression} presentation={current.presentation} />
      <Eyes style={current.eyes} eyeColor={eyeColor} presentation={current.presentation} />
      <FacialHairFront style={current.facialHair} hair={hairTones} />
      <Mouth expression={current.expression} skin={skin} />
      <HairFront style={current.hair} hair={hairTones} />
      {current.flair === "shades" && showFlair ? null : (
        <GlassesFront style={current.glasses} accent={outfit.accentColor} />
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
        <clipPath id={faceClipId}>
          <path d={facePathFor(current.face)} />
        </clipPath>
      </defs>
      {frame === "badge" ? (
        <>
          <circle cx="60" cy="60" r="60" fill={backdrop} />
          <g clipPath={`url(#${clipId})`}>
            <FlairBack flair={current.flair} />
            <HairBack style={current.hair} hair={hairTones} />
            <Neck skin={skin} />
            <OutfitLayer outfit={outfit} />
            {face}
            <FlairFront flair={current.flair} />
            <title>{title}</title>
          </g>
        </>
      ) : (
        <g>
          {frame === "flair" ? <FlairBack flair={current.flair} /> : null}
          <HairBack style={current.hair} hair={hairTones} />
          <Neck skin={skin} />
          {frame === "outfit" ? <OutfitLayer outfit={outfit} /> : <Bust skin={skin} />}
          {face}
          {frame === "flair" ? <FlairFront flair={current.flair} /> : null}
          <title>{title}</title>
        </g>
      )}
    </svg>
  );
}
