import { createContext } from "react";
import type { GlassSkinId } from "./shop";
import type { GlassId } from "./glasses";

export const GlassFinish = createContext<GlassSkinId>("classic");

// Pick a representative bowl for each finish. The player can preview every shape.
const vessels: Partial<Record<GlassSkinId, GlassId>> = {
  frost: "mug",
  lucky: "rocks",
  puffer: "rocks",
  cherry: "highball",
  kraken: "rocks",
  lunar: "wine",
  neon: "highball",
  rose: "coupe",
  tiki: "mug",
  obsidian: "rocks",
  seafoam: "wine",
};
export function sampleGlass(skin: GlassSkinId) {
  return vessels[skin] ?? "martini";
}
