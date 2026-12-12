import type { PlannedDrink } from "./drink-builder";

/** The one answer shape the Mixology Assistant shows. */
export type MixologyAnswer =
  | {
      kind: "question";
      message: string;
    }
  | {
      kind: "drink";
      message: string;
      note: string;
      plan: PlannedDrink;
    };

export const MIXOLOGY_PROMPTS = [
  "Gin, lime and soda",
  "Something sweet",
  "No alcohol",
  "My head hurts",
  "Surprise me",
] as const;
