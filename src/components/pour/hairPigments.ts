import { hairColorFor, originalHairTone, type BartenderLook } from "@/lib/bartender";
import { mixHex } from "./bartenderHairCore";

// Use the same pigments for the crown, the sideburns and the beard. The
// darkest browns reflect copper, black reflects cool slate, and dyes retain
// their hue even on a brightly lit bend.
export function hairPigments(look: BartenderLook) {
  const native = look.hairTone === originalHairTone(look.hair);
  const blonde = native && look.hair === "beach-waves";
  const cool = look.hairTone <= 4 || look.hairTone >= 67;
  const color = hairColorFor(look);
  const base = blonde
    ? "#df9c64"
    : native
      ? cool
        ? "#231d22"
        : mixHex(color, "#a75335", 0.23)
      : color;
  const light = cool ? "#a7a4bb" : "#ffba84";
  const ink = cool ? "#0c070a" : "#10090a";
  return {
    base,
    shade: mixHex(base, ink, 0.48),
    deep: mixHex(base, ink, 0.75),
    satin: mixHex(base, light, blonde ? 0.52 : 0.222),
    tip: mixHex(base, cool ? "#eff0ff" : "#ffe2b6", blonde ? 0.72 : 0.48),
  };
}
