// Front layer combiner for all hairstyles.

import type { HairStyleId } from "@/lib/bartender";

import type { HairColors } from "./bartenderHairCore";
import { HairFrontFemaleA } from "./bartenderHairFrontFemaleA";
import { HairFrontFemaleB } from "./bartenderHairFrontFemaleB";
import { HairFrontMale } from "./bartenderHairFrontMale";

export function HairFront({ style, hair }: { style: HairStyleId; hair: HairColors }) {
  const male = HairFrontMale({ style, hair });
  if (male) return male;
  const femaleA = HairFrontFemaleA({ style, hair });
  if (femaleA) return femaleA;
  return HairFrontFemaleB({ style, hair });
}
