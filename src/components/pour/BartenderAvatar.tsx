// The custom Pour bartender, drawn as a clean flat cartoon portrait:
// soft round shapes, warm brown line art, flat colours and simple shading.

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

function Neck({ skin }: { skin: string }) {
  const shade = mixHex(skin, "#7b3a25", 0.36);
  return (
    <g>
      <path
        d="M50.6 80 L50.6 93.6 C50.6 96.8 55 98.6 60 98.6 C65 98.6 69.4 96.8 69.4 93.6 L69.4 80 Z"
        fill={skin}
        stroke={INK}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M50.8 82 C54.6 88.6 65.4 88.6 69.2 82 L69.2 89.6 Q60 93.8 50.8 89.6 Z" fill={shade} opacity="0.3" />
    </g>
  );
}

/** Bare-shoulder bust used by the plain hairstyle preview cards. */
function Bust({ skin }: { skin: string }) {
  const shade = mixHex(skin, "#7b3a25", 0.3);
  return (
    <g>
      <path
        d="M8 124 C10 108 26 99 45 96 C49 94.4 52 92.6 54 91.4 L66 91.4 C68 92.6 71 94.4 75 96 C94 99 110 108 112 124 Z"
        fill={skin}
        stroke={INK}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M54.2 91.8 C56.4 95.4 63.6 95.4 65.8 91.8 L65.8 94.6 Q60 97.4 54.2 94.6 Z"
        fill={shade}
        opacity="0.22"
      />
    </g>
  );
}

export function BartenderAvatar({
  look,
  size = 40,
  className,
  plain = false,
}: {
  look?: BartenderLook | undefined;
  size?: number;
  className?: string | undefined;
  /** Draw only the bare-shoulder bust on a transparent background. */
  plain?: boolean | undefined;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const clipId = `ba-clip-${uid}`;
  const faceClipId = `ba-face-${uid}`;
  const current = look ?? loadBartenderLook();
  const skin = skinColorFor(current);
  const backdrop = backdropColorFor(current);
  const hairTones = hairPalette(hairColorFor(current));
  const eyeColor = eyeColorFor(current);
  const outfit = outfitById(current.outfit);
  const flair = flairById(current.flair);

  const face = (
    <>
      <FaceLayer shape={current.face} skin={skin} clipId={faceClipId} />
      <Brows expression={current.expression} presentation={current.presentation} />
      <Eyes style={current.eyes} eyeColor={eyeColor} presentation={current.presentation} />
      <FacialHairFront style={current.facialHair} hair={hairTones} />
      <Mouth expression={current.expression} skin={skin} />
      <HairFront style={current.hair} hair={hairTones} />
      {current.flair === "shades" && !plain ? null : (
        <GlassesFront style={current.glasses} accent={outfit.accentColor} />
      )}
    </>
  );

  const title = current.flair !== "none" && !plain ? `${outfit.name}, ${flair.name}` : outfit.name;

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`pf-badge ba-badge${className ? ` ${className}` : ""}`}
      aria-hidden="true"
      focusable="false"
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
      {plain ? (
        <g>
          <HairBack style={current.hair} hair={hairTones} />
          <Neck skin={skin} />
          <Bust skin={skin} />
          {face}
          <title>{title}</title>
        </g>
      ) : (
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
      )}
    </svg>
  );
}
