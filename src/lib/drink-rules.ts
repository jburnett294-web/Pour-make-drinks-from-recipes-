/**
 * The rules of the drink builder. The custom page, the planner and the community
 * drinks all read these, so a change here reaches every drink the app makes.
 */

/** How much of each kind of ingredient one pour adds, in ounces. */
export const AMOUNT_BY_CATEGORY: Record<string, number> = {
  liquors: 1.5,
  liqueurs: 0.5,
  wines: 1,
  juices: 2,
  mixers: 3,
  syrups: 0.5,
  other: 1,
  bitters: 2,
  seasonings: 1,
  garnishes: 1,
  ice: 1,
};

/** These add flavour, not volume, so they never fill the glass. Ice is counted apart. */
export const PORTION_CATEGORIES = new Set(["bitters", "seasonings", "garnishes"]);

/** The glass holds this many ounces of liquid. */
export const CAPACITY = 18;

// The glass sizes live with the glass shapes, so every page reads one list.
export { GLASS_OZ } from "./glasses";

/** The pour sizes the custom page offers, in ounces. */
export const POUR_SIZES = [0.5, 1, 1.5, 2];

/** The glass a mix is served in, read off how much is in it. */
export function glassFor(totalOz: number): string {
  // A full rocks glass holds 8 oz, so 8 oz is a rocks glass, not a highball.
  if (totalOz > 8) return "Highball glass";
  if (totalOz >= 4) return "Rocks glass";
  return "Cocktail glass";
}

/** A drink with a juice, a mixer or a loose pour is shaken; a spirit-only drink is stirred. */
export function methodFor(pours: Array<{ category: string }>): "shake" | "stir" {
  return pours.some(
    (pour) => pour.category === "juices" || pour.category === "mixers" || pour.category === "other",
  )
    ? "shake"
    : "stir";
}

/** The ounces of liquid in a set of pours. */
export function totalOzOf(pours: Array<{ category: string; amount: number }>): number {
  return (
    Math.round(
      pours.reduce(
        (total, pour) => total + (PORTION_CATEGORIES.has(pour.category) ? 0 : pour.amount),
        0,
      ) * 10,
    ) / 10
  );
}

type StepPour = { label: string; category: string; amount: number };

function amounts(pours: StepPour[]): string {
  return pours
    .map((pour) => {
      if (pour.category === "bitters") {
        return `${pour.amount} ${pour.amount === 1 ? "dash" : "dashes"} of ${pour.label.toLowerCase()}`;
      }
      if (pour.category === "seasonings") {
        const pinch = pour.amount === 1 ? "a pinch" : `${pour.amount} pinches`;
        return `${pinch} of ${pour.label.toLowerCase()}`;
      }
      return `${pour.amount} oz ${pour.label.toLowerCase()}`;
    })
    .join(", ");
}

export function listOf(labels: string[]): string {
  if (labels.length === 0) return "";
  if (labels.length === 1) return labels[0]!;
  return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}

/** The four steps the builder writes for a drink, from its own pours. */
export function stepsFor(pours: StepPour[], method: "shake" | "stir", glass: string): string[] {
  // Bitters and seasonings go in with the liquids, so no listed item is left out of a step.
  // Mixers go in at the end, so they keep their bubbles and are not listed twice.
  const mixers = pours.filter((pour) => pour.category === "mixers");
  const body = pours.filter(
    (pour) => pour.category !== "garnishes" && pour.category !== "mixers",
  );
  const inVessel = body.length ? body : mixers;
  const topper = body.length ? mixers : [];
  const garnish = pours.filter((pour) => pour.category === "garnishes").map((pour) => pour.label.toLowerCase());
  const verb = method === "shake" ? "Shake" : "Stir";
  const vessel = method === "shake" ? "shaker" : "mixing glass";
  const rest = topper.length
    ? `Strain into a ${glass.toLowerCase()}, then top with ${listOf(topper.map((pour) => pour.label.toLowerCase()))}.`
    : `Strain into a ${glass.toLowerCase()}.`;
  return [
    `Add ${amounts(inVessel)} to a ${vessel}.`,
    `${verb} with ice for ${method === "shake" ? 10 : 15} seconds.`,
    rest,
    garnish.length ? `Garnish with ${listOf(garnish)}.` : "Serve at once.",
  ];
}
