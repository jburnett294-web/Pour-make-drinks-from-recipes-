// Recipes and serving tips for the offline helper, learned from the Advanced
// assistant on 2026-12-11. Every request uses bar names only, so the local
// planner can pour it. This file is plain data: Offline still needs no network.

export type LearnedClassic = {
  /** Lowercase names that pick this drink, without accents. */
  match: string[];
  name: string;
  /** Bar ingredient labels the local planner reads. */
  request: string;
  /** A short serving tip from the Advanced answer. */
  note: string;
};

export type LearnedMood = {
  /** Mood words that pick this starter drink. */
  words: string[];
  name: string;
  request: string;
  note: string;
};

export const LEARNED_CLASSICS: LearnedClassic[] = [
  {
    match: ["margarita"],
    name: "Margarita",
    request: "Tequila, Triple sec, Lime juice, Simple syrup, Salt",
    note: "Rim the glass with salt for that perfect finish",
  },
  {
    match: ["mojito"],
    name: "Mojito",
    request: "White rum, Lime juice, Simple syrup, Mint leaves, Club soda",
    note: "Muddle the mint gently to release aroma without bruising",
  },
  {
    match: ["gin and tonic"],
    name: "Gin and tonic",
    request: "Gin, Tonic water, Lime wedge",
    note: "Serve over large clear ice cube with a fresh lime wedge squeezed on top.",
  },
  {
    match: ["whiskey sour", "whisky sour"],
    name: "Whiskey sour",
    request: "Bourbon, Lemon juice, Simple syrup, Egg white",
    note: "Serve over ice with a lemon wheel or cocktail cherry garnish",
  },
  {
    match: ["negroni"],
    name: "Negroni",
    request: "Gin, Campari, Sweet vermouth",
    note: "Serve over a large clear ice cube and garnish with an orange peel",
  },
  {
    match: ["old fashioned"],
    name: "Old fashioned",
    request: "Bourbon, Simple syrup, Aromatic bitters, Orange peel",
    note: "Serve over a large clear ice cube for the perfect chill",
  },
  {
    match: ["daiquiri"],
    name: "Daiquiri",
    request: "White rum, Lime juice, Simple syrup",
    note: "Serve it well chilled for the best experience",
  },
  {
    match: ["moscow mule"],
    name: "Moscow mule",
    request: "Vodka, Ginger beer, Lime juice",
    note: "Serve over ice and garnish with a lime wedge.",
  },
  {
    match: ["cosmopolitan"],
    name: "Cosmopolitan",
    request: "Vodka, Triple sec, Cranberry juice, Lime juice",
    note: "Serve it chilled with a lime twist",
  },
  {
    match: ["mai tai"],
    name: "Mai Tai",
    request: "White rum, Dark rum, Orange curacao, Orgeat, Lime juice",
    note: "Serve over crushed ice and garnish with a lime wedge and mint sprig for extra aroma.",
  },
  {
    match: ["paloma"],
    name: "Paloma",
    request: "Tequila, Grapefruit juice, Club soda, Lime juice",
    note: "Rim the glass with a pinch of salt for extra zest",
  },
  {
    match: ["espresso martini"],
    name: "Espresso martini",
    request: "Vodka, Kahlúa, Espresso",
    note: "Serve it chilled and garnish with three coffee beans if you like.",
  },
  {
    match: ["pina colada"],
    name: "Piña colada",
    request: "White rum, Coconut cream, Pineapple juice",
    note: "Serve it chilled and garnish with a pineapple wedge.",
  },
  {
    match: ["aperol spritz"],
    name: "Aperol spritz",
    request: "Aperol, Sparkling wine, Soda water",
    note: "Serve over ice and garnish with an orange peel",
  },
  {
    match: ["bloody mary"],
    name: "Bloody Mary",
    request: "Vodka, Tomato juice, Lemon juice, Celery salt, Ground black pepper",
    note: "Serve over ice with a lemon wedge or olive garnish for extra zest.",
  },
  {
    match: ["mimosa"],
    name: "Mimosa",
    request: "Sparkling wine, Orange juice",
    note: "Serve it chilled and pour the orange juice over the sparkling wine for a gentle mix.",
  },
  {
    match: ["french 75"],
    name: "French 75",
    request: "Gin, Lemon juice, Simple syrup, Sparkling wine",
    note: "Serve it chilled and garnish with a lemon twist",
  },
  {
    match: ["sidecar"],
    name: "Sidecar",
    request: "Cognac, Cointreau, Lemon juice",
    note: "Serve it chilled and garnish with a lemon twist.",
  },
  {
    match: ["pisco sour"],
    name: "Pisco sour",
    request: "Pisco, Lime juice, Simple syrup, Egg white",
    note: "Shake the egg white vigorously for a silky foam, then garnish with a few drops of aromatic bitters on top.",
  },
  {
    match: ["gimlet"],
    name: "Gimlet",
    request: "Gin, Lime juice, Simple syrup",
    note: "Serve it chilled, garnished with a lime wheel.",
  },
  {
    match: ["manhattan"],
    name: "Manhattan",
    request: "Rye whiskey, Sweet vermouth, Aromatic bitters, Cocktail cherry",
    note: "Serve it chilled and garnish with a cocktail cherry",
  },
  {
    match: ["dry martini", "martini"],
    name: "Dry martini",
    request: "Gin, Dry vermouth, Olives",
    note: "Garnish with a single olive or a lemon twist.",
  },
  {
    match: ["boulevardier"],
    name: "Boulevardier",
    request: "Bourbon, Sweet vermouth, Campari",
    note: "Serve over a large clear ice cube and garnish with an orange peel for aromatic zest.",
  },
  {
    match: ["dark and stormy", "dark n stormy"],
    name: "Dark 'n' stormy",
    request: "Dark rum, Ginger beer, Lime juice",
    note: "Serve over plenty of ice and garnish with a lime wedge for extra zest",
  },
  {
    match: ["cuba libre"],
    name: "Cuba libre",
    request: "White rum, Cola, Lime juice",
    note: "Serve over ice with a lime wedge for extra zest",
  },
  {
    match: ["sea breeze"],
    name: "Sea breeze",
    request: "Vodka, Cranberry juice, Grapefruit juice",
    note: "Serve over ice and garnish with a lime wedge if you like.",
  },
  {
    match: ["tequila sunrise"],
    name: "Tequila sunrise",
    request: "Tequila, Orange juice, Grenadine",
    note: "Serve over ice and watch the colors blend as you sip.",
  },
  {
    match: ["tom collins"],
    name: "Tom Collins",
    request: "Gin, Lemon juice, Simple syrup, Club soda",
    note: "Serve over ice and garnish with a lemon wheel.",
  },
  {
    match: ["mint julep"],
    name: "Mint julep",
    request: "Bourbon, Simple syrup, Mint leaves",
    note: "Gently muddle the mint before adding the bourbon and syrup for maximum aroma.",
  },
  {
    match: ["white russian"],
    name: "White Russian",
    request: "Vodka, Coffee liqueur, Heavy cream",
    note: "Serve over ice and give it a gentle stir before sipping.",
  },
];

export const LEARNED_MOODS: LearnedMood[] = [
  {
    words: ["bitter"],
    name: "Negroni",
    request: "Gin, Campari, Sweet vermouth",
    note: "Serve over a large clear ice cube with an orange peel twist.",
  },
  {
    words: ["strong"],
    name: "Strong Old Fashioned",
    request: "Bourbon, Simple syrup, Aromatic bitters",
    note: "Serve over a large clear ice cube and garnish with an orange peel for extra aroma.",
  },
  {
    words: ["fruity", "fruit forward"],
    name: "Tropical Sunset",
    request: "White rum, Pineapple juice, Orange juice, Lime juice",
    note: "Serve over ice and garnish with a lime wedge for an extra zing",
  },
  {
    words: ["tropical"],
    name: "Tropical Breeze",
    request: "White rum, Pineapple juice, Coconut cream, Lime juice",
    note: "Serve over crushed ice for a refreshing chill",
  },
  {
    words: ["spicy"],
    name: "Spicy Lime Tequila",
    request: "Tequila, Lime juice, Simple syrup, Chili powder",
    note: "Rim the glass with a pinch of chili powder for extra kick",
  },
  {
    words: ["coffee"],
    name: "Espresso martini",
    request: "Vodka, Coffee liqueur, Espresso",
    note: "Serve it chilled and garnish with three coffee beans for aroma",
  },
];
