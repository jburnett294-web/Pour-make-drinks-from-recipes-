// Which screen the address bar asks for. Kept separate from the drink screen so the
// "playground is home" rule can be tested without rendering anything.
import { RECIPES } from "./recipes";

export const DEFAULT_FILTER = "all";

/** No drink in the address bar: the Pour Playground, the app's home screen. */
export const PLAYGROUND_DRINK = "";

export type PourSearch = { drink?: string; filter?: string };

// Defaults stay out of the URL: a key is present only when it differs from the default.
export function cleanSearch(drink: unknown, filter: unknown): PourSearch {
  const search: PourSearch = {};
  if (typeof drink === "string" && drink !== PLAYGROUND_DRINK) search.drink = drink;
  if (typeof filter === "string" && filter !== DEFAULT_FILTER) search.filter = filter;
  return search;
}

/** The playground shows whenever the address bar names no drink, including an unknown one. */
export function showsPlayground(drinkId: string): boolean {
  return !RECIPES.some((recipe) => recipe.id === drinkId);
}
