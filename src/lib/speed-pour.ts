// Speed Pour: a 60-second bar-rush duel. Both players race the same random
// order with the same core bar: pourer bottles, mixers and garnishes.
// Every finished drink earns points; wrong, over and under pours cost time and
// points and dump the glass. The highest score after one minute wins.
//
// Everything here is pure data and rules, so the game can be tested without
// drawing it. The screen lives in game/SpeedPour.tsx.

export type ItemGroup = "spirit" | "mixer" | "garnish";

export type ItemId =
  | "vodka"
  | "gin"
  | "whiskey"
  | "rum"
  | "bourbon"
  | "tequila"
  | "brandy"
  | "triple_sec"
  | "campari"
  | "sweet_vermouth"
  | "dry_vermouth"
  | "aperol"
  | "prosecco"
  | "coffee_liqueur"
  | "cola"
  | "tonic"
  | "orange"
  | "lime"
  | "soda"
  | "ginger_beer"
  | "cranberry"
  | "lemon"
  | "simple_syrup"
  | "bitters"
  | "grenadine"
  | "pineapple"
  | "coconut"
  | "espresso"
  | "lime_wedge"
  | "mint"
  | "cherry"
  | "orange_peel"
  | "lemon_wedge"
  | "olive"
  | "salt"
  | "sugar";

export type BarItem = {
  id: ItemId;
  /** The full name on a ticket and in a screen reader label. */
  name: string;
  /** The short name under a bottle or bowl on the bar. */
  short: string;
  group: ItemGroup;
  /** The colour of one pour in the glass. */
  color: string;
};

/**
 * The bartender's core bar: 14 pourer bottles, 14 mixers and 8 garnishes.
 * The rows scroll sideways, starting with the four house pours and four house
 * mixers the game launched with. The full set covers the classic cocktails and
 * the drinks in the order book.
 */
export const BAR_ITEMS: BarItem[] = [
  // Bottles: base spirits, liqueurs, vermouth and sparkling wine.
  { id: "vodka", name: "Vodka", short: "Vodka", group: "spirit", color: "#D8ECF2" },
  { id: "gin", name: "Gin", short: "Gin", group: "spirit", color: "#BFE4D2" },
  { id: "whiskey", name: "Whiskey", short: "Whiskey", group: "spirit", color: "#D49233" },
  { id: "rum", name: "Rum", short: "Rum", group: "spirit", color: "#BC6A2D" },
  { id: "bourbon", name: "Bourbon", short: "Bourbon", group: "spirit", color: "#C07A2E" },
  { id: "tequila", name: "Tequila", short: "Tequila", group: "spirit", color: "#DED19A" },
  { id: "brandy", name: "Brandy", short: "Brandy", group: "spirit", color: "#A95E36" },
  { id: "triple_sec", name: "Triple sec", short: "Triple sec", group: "spirit", color: "#E0A82E" },
  { id: "campari", name: "Campari", short: "Campari", group: "spirit", color: "#CE2E3B" },
  { id: "sweet_vermouth", name: "Sweet vermouth", short: "Sweet verm.", group: "spirit", color: "#8E3D43" },
  { id: "dry_vermouth", name: "Dry vermouth", short: "Dry verm.", group: "spirit", color: "#D7D2A5" },
  { id: "aperol", name: "Aperol", short: "Aperol", group: "spirit", color: "#E97531" },
  { id: "prosecco", name: "Prosecco", short: "Prosecco", group: "spirit", color: "#E6DCA8" },
  { id: "coffee_liqueur", name: "Coffee liqueur", short: "Coffee liq.", group: "spirit", color: "#684331" },
  // Mixers: sodas, juices, syrups, bitters and other cocktail basics.
  { id: "cola", name: "Cola", short: "Cola", group: "mixer", color: "#45271B" },
  { id: "tonic", name: "Tonic", short: "Tonic", group: "mixer", color: "#CFEDE7" },
  { id: "orange", name: "Orange juice", short: "Orange", group: "mixer", color: "#F2A030" },
  { id: "lime", name: "Lime juice", short: "Lime", group: "mixer", color: "#B3CD4E" },
  { id: "soda", name: "Soda water", short: "Soda", group: "mixer", color: "#D4EEF5" },
  { id: "ginger_beer", name: "Ginger beer", short: "Ginger beer", group: "mixer", color: "#C98E3B" },
  { id: "cranberry", name: "Cranberry juice", short: "Cranberry", group: "mixer", color: "#B92E4A" },
  { id: "lemon", name: "Lemon juice", short: "Lemon", group: "mixer", color: "#F6E36B" },
  { id: "simple_syrup", name: "Simple syrup", short: "Simple syrup", group: "mixer", color: "#E9D7A5" },
  { id: "bitters", name: "Aromatic bitters", short: "Bitters", group: "mixer", color: "#7A3929" },
  { id: "grenadine", name: "Grenadine", short: "Grenadine", group: "mixer", color: "#C8203A" },
  { id: "pineapple", name: "Pineapple juice", short: "Pineapple", group: "mixer", color: "#F4D35E" },
  { id: "coconut", name: "Coconut cream", short: "Coconut", group: "mixer", color: "#EFE5C9" },
  { id: "espresso", name: "Espresso", short: "Espresso", group: "mixer", color: "#513629" },
  // Garnishes: bowls on the bar and fruit or herbs in the glass.
  { id: "lime_wedge", name: "Lime wedge", short: "Lime wedge", group: "garnish", color: "#6FAF3E" },
  { id: "mint", name: "Mint", short: "Mint", group: "garnish", color: "#37975F" },
  { id: "cherry", name: "Cherry", short: "Cherry", group: "garnish", color: "#C22C43" },
  { id: "orange_peel", name: "Orange peel", short: "Orange peel", group: "garnish", color: "#EC8125" },
  { id: "lemon_wedge", name: "Lemon wedge", short: "Lemon wedge", group: "garnish", color: "#E8CF46" },
  { id: "olive", name: "Olive", short: "Olive", group: "garnish", color: "#7C8F4D" },
  { id: "salt", name: "Salt rim", short: "Salt", group: "garnish", color: "#F3F0E3" },
  { id: "sugar", name: "Sugar rim", short: "Sugar", group: "garnish", color: "#F4E6B0" },
];

export const BAR_BY_ID = Object.fromEntries(BAR_ITEMS.map((item) => [item.id, item])) as Record<
  ItemId,
  BarItem
>;

export function barItemsIn(group: ItemGroup): BarItem[] {
  return BAR_ITEMS.filter((item) => item.group === group);
}

/** The five glasses, from the smallest to the largest. `pours` is the full glass. */
export const GLASS_KEYS = ["shot", "rocks", "highball", "tall", "jug"] as const;
export type GlassKey = (typeof GLASS_KEYS)[number];

export type GameGlass = {
  key: GlassKey;
  name: string;
  /** How many pours fill this glass. */
  pours: number;
};

export const GAME_GLASSES: Record<GlassKey, GameGlass> = {
  shot: { key: "shot", name: "Shot glass", pours: 2 },
  rocks: { key: "rocks", name: "Rocks glass", pours: 3 },
  highball: { key: "highball", name: "Highball glass", pours: 4 },
  tall: { key: "tall", name: "Tall glass", pours: 5 },
  jug: { key: "jug", name: "Jug", pours: 7 },
};

export type RecipePart = { item: ItemId; count: number };

export type Drink = {
  id: string;
  name: string;
  glass: GlassKey;
  /** What the drink is made of. The total count always fills the glass. */
  parts: RecipePart[];
};

export type Customer = { name: string; look: number };

export type ShiftOrder = Drink & { customer: Customer };

/**
 * The order book. Drinks run from two simple pours in a shot glass to a
 * seven-pour jug with five things in it. No drink uses all twelve items.
 */
export const DRINKS: Drink[] = [
  // Shot glass: two pours, two things.
  { id: "lime-drop", name: "Lime Drop", glass: "shot", parts: [{ item: "vodka", count: 1 }, { item: "lime", count: 1 }] },
  { id: "rum-kick", name: "Rum Kick", glass: "shot", parts: [{ item: "rum", count: 1 }, { item: "orange", count: 1 }] },
  { id: "gin-snap", name: "Gin Snap", glass: "shot", parts: [{ item: "gin", count: 1 }, { item: "lime", count: 1 }] },

  // Rocks glass: three pours.
  { id: "vodka-tonic", name: "Vodka Tonic", glass: "rocks", parts: [{ item: "vodka", count: 1 }, { item: "tonic", count: 1 }, { item: "lime_wedge", count: 1 }] },
  { id: "whiskey-cherry", name: "Whiskey Cherry", glass: "rocks", parts: [{ item: "whiskey", count: 2 }, { item: "cherry", count: 1 }] },
  { id: "gin-gimlet", name: "Gin Gimlet", glass: "rocks", parts: [{ item: "gin", count: 2 }, { item: "lime", count: 1 }] },
  { id: "rum-gold", name: "Rum Gold", glass: "rocks", parts: [{ item: "rum", count: 2 }, { item: "orange_peel", count: 1 }] },

  // Highball glass: four pours.
  { id: "gin-tonic", name: "Gin & Tonic", glass: "highball", parts: [{ item: "gin", count: 2 }, { item: "tonic", count: 1 }, { item: "lime_wedge", count: 1 }] },
  { id: "whiskey-cola", name: "Whiskey Cola", glass: "highball", parts: [{ item: "whiskey", count: 1 }, { item: "cola", count: 2 }, { item: "cherry", count: 1 }] },
  { id: "vodka-lime-fizz", name: "Vodka Lime Fizz", glass: "highball", parts: [{ item: "vodka", count: 1 }, { item: "lime", count: 1 }, { item: "tonic", count: 2 }] },
  { id: "rum-cooler", name: "Rum Cooler", glass: "highball", parts: [{ item: "rum", count: 1 }, { item: "orange", count: 2 }, { item: "mint", count: 1 }] },
  { id: "garden-highball", name: "Garden Highball", glass: "highball", parts: [{ item: "gin", count: 1 }, { item: "tonic", count: 1 }, { item: "lime", count: 1 }, { item: "mint", count: 1 }] },

  // Tall glass: five pours.
  { id: "long-gin", name: "Long Gin", glass: "tall", parts: [{ item: "gin", count: 1 }, { item: "tonic", count: 2 }, { item: "lime", count: 1 }, { item: "lime_wedge", count: 1 }] },
  { id: "rum-runner", name: "Rum Runner", glass: "tall", parts: [{ item: "rum", count: 2 }, { item: "orange", count: 2 }, { item: "cherry", count: 1 }] },
  { id: "whiskey-smash", name: "Whiskey Smash", glass: "tall", parts: [{ item: "whiskey", count: 1 }, { item: "cola", count: 2 }, { item: "orange_peel", count: 1 }, { item: "cherry", count: 1 }] },
  { id: "high-tide", name: "High Tide", glass: "tall", parts: [{ item: "vodka", count: 1 }, { item: "lime", count: 1 }, { item: "tonic", count: 2 }, { item: "mint", count: 1 }] },
  { id: "house-special", name: "House Special", glass: "tall", parts: [{ item: "gin", count: 1 }, { item: "rum", count: 1 }, { item: "orange", count: 1 }, { item: "lime", count: 1 }, { item: "cola", count: 1 }] },

  // Jug: seven pours, the largest glass on the bar.
  { id: "party-rum-punch", name: "Party Rum Punch", glass: "jug", parts: [{ item: "rum", count: 2 }, { item: "orange", count: 2 }, { item: "cola", count: 1 }, { item: "lime", count: 1 }, { item: "mint", count: 1 }] },
  { id: "jug-and-tonic", name: "Jug & Tonic", glass: "jug", parts: [{ item: "gin", count: 2 }, { item: "tonic", count: 3 }, { item: "lime", count: 1 }, { item: "lime_wedge", count: 1 }] },
  { id: "whiskey-jug", name: "Whiskey Jug", glass: "jug", parts: [{ item: "whiskey", count: 2 }, { item: "cola", count: 3 }, { item: "cherry", count: 1 }, { item: "orange_peel", count: 1 }] },
  { id: "sunset-jug", name: "Sunset Jug", glass: "jug", parts: [{ item: "vodka", count: 2 }, { item: "orange", count: 2 }, { item: "lime", count: 1 }, { item: "tonic", count: 1 }, { item: "mint", count: 1 }] },

  // Classic cocktails from the bar essentials. The game keeps to its five
  // glasses, so each classic fills the glass it is served in.
  { id: "margarita", name: "Margarita", glass: "highball", parts: [{ item: "tequila", count: 1 }, { item: "triple_sec", count: 1 }, { item: "lime", count: 1 }, { item: "salt", count: 1 }] },
  { id: "mojito", name: "Mojito", glass: "tall", parts: [{ item: "rum", count: 1 }, { item: "lime", count: 1 }, { item: "simple_syrup", count: 1 }, { item: "mint", count: 1 }, { item: "soda", count: 1 }] },
  { id: "old-fashioned", name: "Old Fashioned", glass: "rocks", parts: [{ item: "bourbon", count: 1 }, { item: "simple_syrup", count: 1 }, { item: "bitters", count: 1 }] },
  { id: "negroni", name: "Negroni", glass: "rocks", parts: [{ item: "gin", count: 1 }, { item: "campari", count: 1 }, { item: "sweet_vermouth", count: 1 }] },
  { id: "dry-martini", name: "Dry Martini", glass: "rocks", parts: [{ item: "gin", count: 1 }, { item: "dry_vermouth", count: 1 }, { item: "olive", count: 1 }] },
  { id: "manhattan", name: "Manhattan", glass: "rocks", parts: [{ item: "bourbon", count: 1 }, { item: "sweet_vermouth", count: 1 }, { item: "bitters", count: 1 }] },
  { id: "daiquiri", name: "Daiquiri", glass: "rocks", parts: [{ item: "rum", count: 1 }, { item: "lime", count: 1 }, { item: "simple_syrup", count: 1 }] },
  { id: "whiskey-sour", name: "Whiskey Sour", glass: "rocks", parts: [{ item: "bourbon", count: 1 }, { item: "lemon", count: 1 }, { item: "simple_syrup", count: 1 }] },
  { id: "cosmopolitan", name: "Cosmopolitan", glass: "highball", parts: [{ item: "vodka", count: 1 }, { item: "triple_sec", count: 1 }, { item: "cranberry", count: 1 }, { item: "lime", count: 1 }] },
  { id: "moscow-mule", name: "Moscow Mule", glass: "rocks", parts: [{ item: "vodka", count: 1 }, { item: "ginger_beer", count: 1 }, { item: "lime", count: 1 }] },
  { id: "sidecar", name: "Sidecar", glass: "rocks", parts: [{ item: "brandy", count: 1 }, { item: "triple_sec", count: 1 }, { item: "lemon", count: 1 }] },
  { id: "aperol-spritz", name: "Aperol Spritz", glass: "highball", parts: [{ item: "prosecco", count: 1 }, { item: "aperol", count: 1 }, { item: "soda", count: 1 }, { item: "orange_peel", count: 1 }] },
  { id: "tequila-sunrise", name: "Tequila Sunrise", glass: "highball", parts: [{ item: "tequila", count: 1 }, { item: "orange", count: 2 }, { item: "grenadine", count: 1 }] },
  { id: "pina-colada", name: "Pina Colada", glass: "tall", parts: [{ item: "rum", count: 2 }, { item: "pineapple", count: 2 }, { item: "coconut", count: 1 }] },
  { id: "tom-collins", name: "Tom Collins", glass: "tall", parts: [{ item: "gin", count: 1 }, { item: "lemon", count: 1 }, { item: "simple_syrup", count: 1 }, { item: "soda", count: 1 }, { item: "lemon_wedge", count: 1 }] },
  { id: "lemon-drop", name: "Lemon Drop", glass: "highball", parts: [{ item: "vodka", count: 1 }, { item: "lemon", count: 1 }, { item: "simple_syrup", count: 1 }, { item: "sugar", count: 1 }] },
  { id: "espresso-martini", name: "Espresso Martini", glass: "highball", parts: [{ item: "vodka", count: 1 }, { item: "coffee_liqueur", count: 1 }, { item: "espresso", count: 1 }, { item: "simple_syrup", count: 1 }] },

  // Bar-scatter drinks: their ingredients sit far apart on the shelves, so
  // they ask for more scrolling. Simple drinks stay in the book too.
  { id: "coffee-kick", name: "Coffee Kick", glass: "shot", parts: [{ item: "coffee_liqueur", count: 1 }, { item: "espresso", count: 1 }] },
  { id: "campari-soda", name: "Campari Soda", glass: "rocks", parts: [{ item: "campari", count: 1 }, { item: "soda", count: 1 }, { item: "orange_peel", count: 1 }] },
  { id: "coffee-colada", name: "Coffee Colada", glass: "highball", parts: [{ item: "rum", count: 1 }, { item: "coffee_liqueur", count: 1 }, { item: "pineapple", count: 1 }, { item: "coconut", count: 1 }] },
  { id: "espresso-tonic", name: "Espresso Tonic", glass: "highball", parts: [{ item: "gin", count: 1 }, { item: "coffee_liqueur", count: 1 }, { item: "espresso", count: 1 }, { item: "tonic", count: 1 }] },
  { id: "pineapple-spritz", name: "Pineapple Spritz", glass: "highball", parts: [{ item: "prosecco", count: 1 }, { item: "aperol", count: 1 }, { item: "pineapple", count: 1 }, { item: "soda", count: 1 }] },
  { id: "pineapple-margarita", name: "Pineapple Margarita", glass: "tall", parts: [{ item: "tequila", count: 1 }, { item: "triple_sec", count: 1 }, { item: "lime", count: 1 }, { item: "pineapple", count: 1 }, { item: "salt", count: 1 }] },
  { id: "coconut-hurricane", name: "Coconut Hurricane", glass: "jug", parts: [{ item: "rum", count: 2 }, { item: "brandy", count: 1 }, { item: "pineapple", count: 2 }, { item: "coconut", count: 1 }, { item: "grenadine", count: 1 }] },
  { id: "prosecco-punch", name: "Prosecco Punch", glass: "jug", parts: [{ item: "prosecco", count: 2 }, { item: "brandy", count: 1 }, { item: "pineapple", count: 2 }, { item: "grenadine", count: 1 }, { item: "lemon_wedge", count: 1 }] },
];

// Where each item sits on its own shelf, from the first slot to the last.
const BAR_POSITION = (() => {
  const positions = {} as Record<ItemId, number>;
  const counts: Record<ItemGroup, number> = { spirit: 0, mixer: 0, garnish: 0 };
  for (const item of BAR_ITEMS) {
    positions[item.id] = counts[item.group];
    counts[item.group] += 1;
  }
  return positions;
})();

/** How far right the drink sends the player on each bar shelf. */
export function drinkSpread(drink: Drink): number {
  const far: Record<ItemGroup, number> = { spirit: -1, mixer: -1, garnish: -1 };
  for (const part of drink.parts) {
    const item = BAR_BY_ID[part.item];
    far[item.group] = Math.max(far[item.group], BAR_POSITION[part.item]);
  }
  return (Object.values(far) as number[]).reduce((sum, index) => sum + Math.max(0, index), 0);
}

/** The first spirit in the drink, used to vary back-to-back orders. */
export function drinkSpirit(drink: Drink): ItemId | undefined {
  return drink.parts.find((part) => BAR_BY_ID[part.item].group === "spirit")?.item;
}

/** Fun order weight: far-scattered drinks come up more often than basic ones. */
export function orderWeight(drink: Drink): number {
  return 1 + drinkSpread(drink) / 4;
}

/** Pick one drink from a list, with far-scattered drinks weighted higher. */
export function pickWeightedDrink(pool: Drink[], random: () => number = Math.random): Drink {
  if (!pool.length) throw new Error("The order pool is empty.");
  let total = 0;
  for (const drink of pool) total += orderWeight(drink);
  let roll = random() * total;
  for (const drink of pool) {
    roll -= orderWeight(drink);
    if (roll < 0) return drink;
  }
  return pool[pool.length - 1]!;
}

/**
 * A random drink for the next customer. It never repeats the last drink, and
 * it changes the glass and base spirit when it can, so orders stay varied.
 */
export function randomOrderDrink(
  previousName?: string,
  random: () => number = Math.random,
): Drink {
  const previous = previousName ? DRINKS.find((drink) => drink.name === previousName) : undefined;
  let pool = DRINKS.filter((drink) => drink.name !== previousName);
  if (previous) {
    const differentGlass = pool.filter((drink) => drink.glass !== previous.glass);
    if (differentGlass.length) pool = differentGlass;
    const spirit = drinkSpirit(previous);
    const differentSpirit = pool.filter((drink) => drinkSpirit(drink) !== spirit);
    if (spirit && differentSpirit.length) pool = differentSpirit;
  }
  return pickWeightedDrink(pool.length ? pool : DRINKS, random);
}

/** The people who come to the bar. `look` picks one of the drawn faces. */
export const CUSTOMERS: Customer[] = [
  { name: "Maya", look: 0 },
  { name: "Theo", look: 1 },
  { name: "Jules", look: 2 },
  { name: "Nico", look: 3 },
  { name: "Ava", look: 4 },
  { name: "Sam", look: 5 },
  { name: "Rae", look: 6 },
  { name: "Kai", look: 7 },
  { name: "Lou", look: 8 },
  { name: "Ivy", look: 9 },
];

/**
 * The names the rival can take for a shift. They stay apart from the order
 * customers, so the bar never has two people with the same name.
 */
export const RIVAL_NAMES = ["Dex", "Marla", "Otis", "Nell", "Vince", "Faye", "Gus", "Lena", "Hugo", "Tess"];

/** One shift is five orders: one in each glass size, in random order. */
export const SHIFT_ORDERS = 5;
/** A one-minute robot race uses a long run of random orders, never the same twice in a row. */
export const RUN_ORDERS = 36;

export function totalPours(drink: Drink): number {
  return drink.parts.reduce((sum, part) => sum + part.count, 0);
}

/** The recipe as single pours, in the order the ticket lists them. Used by the rival. */
export function orderPours(drink: Drink): ItemId[] {
  const pours: ItemId[] = [];
  for (const part of drink.parts) {
    for (let count = 0; count < part.count; count += 1) pours.push(part.item);
  }
  return pours;
}

/** How many pours of one item are in a list. */
export function pouredCount(pours: ItemId[], item: ItemId): number {
  let count = 0;
  for (const pour of pours) if (pour === item) count += 1;
  return count;
}

/** True when the glass holds exactly the recipe and nothing else. */
export function isComplete(drink: Drink, pours: ItemId[]): boolean {
  if (pours.length !== totalPours(drink)) return false;
  return drink.parts.every((part) => pouredCount(pours, part.item) === part.count);
}

/** True when one more pour of this item belongs in the glass. */
export function needsPour(drink: Drink, pours: ItemId[], item: ItemId): boolean {
  const part = drink.parts.find((entry) => entry.item === item);
  return Boolean(part && pouredCount(pours, item) < part.count);
}

/** A ticket chip: the item, what it needs, and how much is already in the glass. */
export type RecipeChip = {
  item: BarItem;
  total: number;
  done: number;
  left: number;
};

export function recipeChips(drink: Drink, pours: ItemId[]): RecipeChip[] {
  return drink.parts.map((part) => {
    const done = Math.min(part.count, pouredCount(pours, part.item));
    return { item: BAR_BY_ID[part.item], total: part.count, done, left: part.count - done };
  });
}

function shuffle<T>(list: T[], random: () => number): T[] {
  const out = [...list];
  for (let at = out.length - 1; at > 0; at -= 1) {
    const swap = Math.min(at, Math.floor(random() * (at + 1)));
    [out[at], out[swap]] = [out[swap]!, out[at]!];
  }
  return out;
}

function pickOne<T>(list: T[], random: () => number): T {
  return list[Math.min(list.length - 1, Math.max(0, Math.floor(random() * list.length)))]!;
}

/** Pick the rival's name for a new shift. */
export function pickRivalName(random: () => number = Math.random): string {
  return pickOne(RIVAL_NAMES, random);
}

/**
 * A new shift: one random drink from each glass size (so every shift runs from
 * the shot to the jug), a random order, and five different customers.
 */
export function makeShift(random: () => number = Math.random): ShiftOrder[] {
  const drinks = shuffle(
    GLASS_KEYS.map((glass) =>
      pickWeightedDrink(
        DRINKS.filter((drink) => drink.glass === glass),
        random,
      ),
    ),
    random,
  );
  const customers = shuffle(CUSTOMERS, random).slice(0, drinks.length);
  return drinks.map((drink, index) => ({
    ...drink,
    customer: customers[index % customers.length]!,
  }));
}

/**
 * A one-minute run of random orders. Every drink is a real order book drink;
 * far-scattered drinks come up more often, and each order changes the drink,
 * glass and base spirit from the one before when it can.
 */
export function makeOrderRun(
  random: () => number = Math.random,
  count: number = RUN_ORDERS,
): ShiftOrder[] {
  const total = Math.max(1, Math.floor(count));
  const out: ShiftOrder[] = [];
  let previousName = "";
  let previousCustomer = "";
  for (let index = 0; index < total; index += 1) {
    const drink = randomOrderDrink(previousName || undefined, random);
    const people = CUSTOMERS.filter((person) => person.name !== previousCustomer);
    const customer = people[Math.min(people.length - 1, Math.max(0, Math.floor(random() * people.length)))]!;
    out.push({ ...drink, customer });
    previousName = drink.name;
    previousCustomer = customer.name;
  }
  return out;
}

/** A pour or a dump on the rival's side. Times are milliseconds after "go". */
export type BotEvent = { at: number; kind: "pour" | "dump"; item: ItemId };

export type BotPlan = {
  events: BotEvent[];
  /** When the rival's last pour lands, which is when the rival serves. */
  serveAt: number;
};

/** A wrong item for the rival to fumble: anything except its next right pour. */
function fumbleItem(next: ItemId, random: () => number): ItemId {
  const choices = BAR_ITEMS.filter((item) => item.id !== next);
  return pickOne(choices, random).id;
}

/** How the rival's speed and steadiness change from one order to the next. */
export type BotDifficulty = {
  /** The 1-based order number in the shift. */
  round: number;
  /** Time to read the ticket before the first pour, in milliseconds. */
  readMin: number;
  readMax: number;
  /** Time between one pour and the next, in milliseconds. */
  gapMin: number;
  gapMax: number;
  /** Chance to spoil one glass in the order, never on the first pour. */
  fumbleChance: number;
  /** Pause after dumping a spoiled glass, in milliseconds. */
  pauseMin: number;
  pauseMax: number;
  /** Chance to add a short human pause before the next pour. */
  hesitationChance: number;
};

/** Order 1: a long look at the ticket, slow pours and many fumbles. */
const BOT_EASY = { readMin: 1500, readMax: 2400, gapMin: 1150, gapMax: 1950, fumbleChance: 0.42, pauseMin: 650, pauseMax: 1050, hesitationChance: 0.26 };
/** The last order: a quick read, fast pours and few fumbles. */
const BOT_HARD = { readMin: 550, readMax: 950, gapMin: 430, gapMax: 720, fumbleChance: 0.06, pauseMin: 380, pauseMax: 620, hesitationChance: 0.10 };

/**
 * The rival's level for one order. Order 1 is the easy setting, the last order
 * is the hard setting, and each order between them moves the rival halfway on
 * to the next step: a shorter read, faster pours and fewer fumbles.
 */
export function botDifficulty(round: number): BotDifficulty {
  const t = Math.min(1, Math.max(0, (round - 1) / Math.max(1, SHIFT_ORDERS - 1)));
  const mix = (easy: number, hard: number) => easy + (hard - easy) * t;
  return {
    round,
    readMin: Math.round(mix(BOT_EASY.readMin, BOT_HARD.readMin)),
    readMax: Math.round(mix(BOT_EASY.readMax, BOT_HARD.readMax)),
    gapMin: Math.round(mix(BOT_EASY.gapMin, BOT_HARD.gapMin)),
    gapMax: Math.round(mix(BOT_EASY.gapMax, BOT_HARD.gapMax)),
    fumbleChance: mix(BOT_EASY.fumbleChance, BOT_HARD.fumbleChance),
    pauseMin: Math.round(mix(BOT_EASY.pauseMin, BOT_HARD.pauseMin)),
    pauseMax: Math.round(mix(BOT_EASY.pauseMax, BOT_HARD.pauseMax)),
    hesitationChance: mix(BOT_EASY.hesitationChance, BOT_HARD.hesitationChance),
  };
}

/** How many early player drinks set the rival's speed. */
export const BOT_PACE_DRINKS = 3;
/** The rival's pace limits and starting pace, in milliseconds per pour. */
export const BOT_PACE_MIN = 650;
export const BOT_PACE_MAX = 3600;
export const BOT_PACE_START = 1900;

/**
 * The rival's pace from the player's first three drinks, in milliseconds per
 * pour. Returns null until three drinks are measured. The result stays inside
 * the playable range.
 */
export function botPaceFromDrinks(samples: number[]): number | null {
  const first = samples.slice(0, BOT_PACE_DRINKS);
  if (first.length < BOT_PACE_DRINKS) return null;
  let total = 0;
  for (const sample of first) {
    if (!Number.isFinite(sample) || sample <= 0) return null;
    total += sample;
  }
  return Math.min(BOT_PACE_MAX, Math.max(BOT_PACE_MIN, Math.round(total / first.length)));
}

/**
 * The rival's settings for a player's pace (ms per pour). A faster player gets
 * a shorter read, smaller gaps and fewer fumbles; a slower player gets a
 * steadier, slower rival.
 */
export function botDifficultyForPace(paceMsPerPour: number): BotDifficulty {
  const raw = Number.isFinite(paceMsPerPour) ? paceMsPerPour : BOT_PACE_START;
  const pace = Math.min(BOT_PACE_MAX, Math.max(BOT_PACE_MIN, Math.round(raw)));
  const t = (pace - BOT_PACE_MIN) / (BOT_PACE_MAX - BOT_PACE_MIN);
  const gapMin = Math.round(pace * 0.82);
  const gapMax = Math.round(pace * 1.2);
  const readMin = Math.round(pace * 0.78);
  const readMax = Math.round(pace * 1.3);
  const pauseMin = Math.max(260, Math.round(gapMin * 0.55));
  const pauseMax = Math.max(pauseMin + 140, Math.round(gapMax * 0.65));
  return {
    round: BOT_PACE_DRINKS + 1,
    readMin,
    readMax,
    gapMin,
    gapMax,
    fumbleChance: 0.06 + 0.14 * t,
    pauseMin,
    pauseMax,
    hesitationChance: 0.08 + 0.12 * t,
  };
}

function planForDifficulty(drink: Drink, level: BotDifficulty, random: () => number): BotPlan {
  const steps = orderPours(drink);
  const events: BotEvent[] = [];
  // Read the ticket before the first pour.
  let at = Math.round(level.readMin + random() * (level.readMax - level.readMin));
  // One fumble chance per order, never on the first pour.
  const fumbleAt =
    random() < level.fumbleChance ? 1 + Math.floor(random() * Math.max(1, steps.length - 1)) : -1;
  let fumbled = false;
  let index = 0;
  while (index < steps.length) {
    const item = steps[index]!;
    if (!fumbled && index === fumbleAt) {
      fumbled = true;
      const wrong = fumbleItem(item, random);
      events.push({ at, kind: "pour", item: wrong });
      at += 200;
      events.push({ at, kind: "dump", item: wrong });
      at += Math.round(level.pauseMin + random() * (level.pauseMax - level.pauseMin));
      // The dump emptied the glass, so the whole recipe starts again.
      index = 0;
      continue;
    }
    events.push({ at, kind: "pour", item });
    index += 1;
    if (index < steps.length) {
      at += Math.round(level.gapMin + random() * (level.gapMax - level.gapMin));
      // Now and then the rival pauses to check the ticket before its next pour.
      if (random() < level.hesitationChance) {
        at += Math.round(level.pauseMin * (0.25 + random() * 0.25));
      }
    }
  }
  const last = events[events.length - 1]!;
  return { events, serveAt: last.at };
}

/**
 * The rival's timing for one order at the given round (1 is easy, 5 is hard).
 * The rival reads the ticket and pours one item at a time. Sometimes it fumbles
 * once: a quick wrong pour is dumped, and the rival starts that glass again
 * from the first item, just as the player must. It serves on its last pour, as
 * the player does.
 */
export function planBot(drink: Drink, random: () => number = Math.random, round = 1): BotPlan {
  return planForDifficulty(drink, botDifficulty(round), random);
}

/** The rival's timing for one order at the player's measured pace. */
export function planBotForPace(
  drink: Drink,
  paceMsPerPour: number,
  random: () => number = Math.random,
): BotPlan {
  return planForDifficulty(drink, botDifficultyForPace(paceMsPerPour), random);
}

/** What is in the rival's glass at a moment after "go". */
export function botGlassAt(plan: BotPlan, elapsed: number): ItemId[] {
  const glass: ItemId[] = [];
  for (const event of plan.events) {
    if (event.at > elapsed) break;
    if (event.kind === "dump") glass.length = 0;
    else glass.push(event.item);
  }
  return glass;
}

/** True while the rival's latest pour or dump is fresh enough to animate. */
export function botIsPouring(plan: BotPlan, elapsed: number): boolean {
  let last: BotEvent | null = null;
  for (const event of plan.events) {
    if (event.at > elapsed) break;
    last = event;
  }
  return Boolean(last && last.kind === "pour" && elapsed - last.at < 360);
}

export function botJustDumped(plan: BotPlan, elapsed: number): boolean {
  let last: BotEvent | null = null;
  for (const event of plan.events) {
    if (event.at > elapsed) break;
    last = event;
  }
  return Boolean(last && last.kind === "dump" && elapsed - last.at < 360);
}

/** One side of a race: the player or the rival. */
export type Side = "you" | "rival";

export type DefaultWin = {
  /** The side that gets the shift. */
  winner: Side;
  title: string;
  note: string;
};

/**
 * Leaving a shift before it ends gives the win to the other side by default,
 * whatever the score is at that point.
 */
export function defaultWin(leaver: Side): DefaultWin {
  if (leaver === "you") {
    return {
      winner: "rival",
      title: "Rival wins by default",
      note: "You left the shift, so your rival takes the win by default.",
    };
  }
  return {
    winner: "you",
    title: "You win by default",
    note: "Your rival left the shift, so you take the win by default.",
  };
}

/** A winning time for the screen, in seconds with one decimal. */
export function formatSeconds(ms: number): string {
  return `${(Math.max(0, ms) / 1000).toFixed(1)}s`;
}
