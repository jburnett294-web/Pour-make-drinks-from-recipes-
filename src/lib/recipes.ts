// Recipe content for Pour, carried over from the original app.
import { planDrink } from "./drink-builder";
import { CUSTOM_INGREDIENTS } from "./drink-catalogue";
export type Ingredient = { n: string; a: number; u: string; c?: string; fillMl?: number };

/** The five seasonal windows. Ten drinks belong to each one. */
export type SeasonalId = "festive" | "valentine" | "spring" | "summer" | "autumn";

export type Recipe = {
  id: string;
  name: string;
  /** Non-alcoholic. */
  na: boolean;
  /** Opens without the one-off price, for a drink meant to be for everyone. */
  free?: boolean;
  cat?: "comm";
  /** The seasonal window this drink belongs to. It shows only in that window. */
  seasonal?: SeasonalId;
  tag?: string;
  by?: string;
  glass: string;
  ing: Ingredient[];
  steps: string[];
  /** The maker's own marks for a saved mix. The ingredients do not set them. */
  character?: { healthy: boolean; sweet: boolean; boozy: boolean };
};

export type SeasonalPeriod = {
  id: SeasonalId;
  label: string;
  /** [month, day], both 1-based. A window that starts after it ends wraps the year. */
  start: [number, number];
  end: [number, number];
};

// The windows do not overlap, and they cover every day of the year.
export const SEASONAL_PERIODS: SeasonalPeriod[] = [
  { id: "festive", label: "Christmas and New Year", start: [12, 1], end: [1, 31] },
  { id: "valentine", label: "Valentine's Day", start: [2, 1], end: [2, 29] },
  { id: "spring", label: "Spring", start: [3, 1], end: [5, 31] },
  { id: "summer", label: "Summer", start: [6, 1], end: [8, 31] },
  { id: "autumn", label: "Autumn", start: [9, 1], end: [11, 30] },
];

/**
 * The community drinks are planned the same way the custom page plans a drink: the
 * bar list, the pour sizes, the glass and the steps all come from one rule set, so
 * every shared drink can be poured again in the builder.
 */
type CommunitySpec = { id: string; name: string; by: string; request: string };

const COMMUNITY_SPECS: CommunitySpec[] = [
  { id: "hibiscusfizz", name: "Hibiscus Ginger Fizz", by: "@maya_mixes", request: "grenadine ginger ale lime juice mint leaves" },
  { id: "coldbrewtonic", name: "Cold Brew Tonic", by: "@brewbyjo", request: "cold brew coffee tonic water orange peel" },
  { id: "cucumberbasil", name: "Cucumber Basil Cooler", by: "@gardentoglass", request: "apple juice cucumber ribbon basil leaves lime juice sparkling water" },
  { id: "spicedcider", name: "Spiced Apple Cider", by: "@cozycorner", request: "apple juice cinnamon stick lemon juice honey syrup sparkling water" },
  { id: "cucumbermintinfusion0", name: "Cucumber Mint Infusion", by: "@citruslab", request: "cucumber ribbon mint leaves apple juice lime juice sparkling water" },
  { id: "gingerlemondetox1", name: "Ginger Lemon Detox", by: "@the_mixmuse", request: "ginger ale lemon juice honey syrup mint leaves" },
  { id: "watermeloncooler2", name: "Watermelon Cooler", by: "@herbalhour", request: "watermelon juice lime juice mint leaves sparkling water" },
  { id: "greenapplehydrator3", name: "Green Apple Hydrator", by: "@glassworks", request: "apple juice lime juice mint leaves sparkling water" },
  { id: "coconutwaterfresca4", name: "Coconut Water Fresca", by: "@slowpourclub", request: "coconut water lime juice sparkling water mint leaves" },
  { id: "beetrootboost5", name: "Berry Boost", by: "@saltandzest", request: "cranberry juice cherry juice orange juice honey syrup" },
  { id: "lemonbalmicedtea6", name: "Lemon Iced Tea", by: "@quietbars", request: "brewed tea lemon juice honey syrup mint leaves" },
  { id: "aloeveralimeade7", name: "Limeade", by: "@the_teahouse", request: "lime juice lemon juice simple syrup soda water" },
  { id: "chialimerefresher8", name: "Lime Refresher", by: "@wellnesspours", request: "lime juice sparkling water simple syrup mint leaves" },
  { id: "cucumberkiwicrush9", name: "Cucumber Apple Crush", by: "@midnightmixer", request: "cucumber ribbon apple juice lime juice ginger ale mint leaves" },
  { id: "hibiscuslimecooler10", name: "Hibiscus Lime Cooler", by: "@gardenbar", request: "grenadine lime juice sparkling water honey syrup" },
  { id: "mintygreentea11", name: "Minty Green Tea", by: "@cleanpourco", request: "brewed tea mint leaves honey syrup lemon juice" },
  { id: "coconutlimeagua12", name: "Coconut Lime Agua", by: "@shakerfiles", request: "coconut water lime juice sparkling water agave syrup" },
  { id: "pomegranatespritz13", name: "Pomegranate Spritz", by: "@sundownset", request: "pomegranate juice sparkling water lime juice simple syrup" },
  { id: "blueberryoatshake14", name: "Cherry Cream Shake", by: "@brightglass", request: "heavy cream cherry juice vanilla syrup strawberry" },
  { id: "turmericgoldenmilk15", name: "Golden Spice Milk", by: "@rootandsoda", request: "heavy cream honey syrup cinnamon nutmeg" },
  { id: "cucumbercelerypress16", name: "Cucumber Press", by: "@studio_rye", request: "cucumber ribbon apple juice lime juice ginger ale" },
  { id: "grapefruitsparkler17", name: "Grapefruit Sparkler", by: "@thecoolcompass", request: "grapefruit juice sparkling water simple syrup grapefruit bitters" },
  { id: "mangolassilight18", name: "Peach Coconut Cooler", by: "@verdebar", request: "peach juice coconut water lime juice honey syrup" },
  { id: "strawberrybasilwater19", name: "Strawberry Basil Water", by: "@pourjournal", request: "strawberry basil leaves sparkling water lime juice" },
  { id: "pineapplegingerrefresher20", name: "Pineapple Ginger Refresher", by: "@littleblender", request: "pineapple juice ginger ale lime juice mint leaves" },
  { id: "melonmintwater21", name: "Mint Water", by: "@batchandbloom", request: "mint leaves sparkling water lime juice simple syrup" },
  { id: "orangecarrotzing22", name: "Orange Zing", by: "@thesodalist", request: "orange juice lemon juice ginger ale honey syrup" },
  { id: "pearandfennelcooler23", name: "Pear Cooler", by: "@copperleaf", request: "pear juice lemon juice rosemary sprig sparkling water" },
  { id: "raspberryleaficedcooler24", name: "Berry Iced Cooler", by: "@citruslab", request: "cranberry juice brewed tea lemon juice honey syrup" },
  { id: "cucumberlimespritz25", name: "Cucumber Lime Spritz", by: "@the_mixmuse", request: "cucumber ribbon lime juice sparkling water mint leaves" },
  { id: "cherryhibiscustea26", name: "Cherry Tea", by: "@herbalhour", request: "cherry juice grenadine brewed tea lemon juice" },
  { id: "saltlimehydrator27", name: "Salt Lime Hydrator", by: "@glassworks", request: "lime juice sparkling water salt agave syrup" },
  { id: "applecinnamonwater28", name: "Apple Cinnamon Water", by: "@slowpourclub", request: "apple juice cinnamon stick sparkling water lemon juice" },
  { id: "cantaloupecooler29", name: "Peach Cooler", by: "@saltandzest", request: "peach juice lime juice sparkling water mint leaves" },
  { id: "lemonthymewater30", name: "Lemon Thyme Water", by: "@quietbars", request: "lemon juice thyme sprig sparkling water honey syrup" },
  { id: "kaleapplecleanser31", name: "Green Apple Cleanser", by: "@the_teahouse", request: "apple juice cucumber ribbon lemon juice mint leaves" },
  { id: "peachicedtea32", name: "Peach Iced Tea", by: "@wellnesspours", request: "peach juice brewed tea lemon juice honey syrup" },
  { id: "blackberrysagewater33", name: "Blackberry Water", by: "@midnightmixer", request: "blackberries sparkling water lemon juice honey syrup" },
  { id: "cucumberlemondetox34", name: "Cucumber Lemon Detox", by: "@gardenbar", request: "cucumber ribbon lemon juice mint leaves sparkling water" },
  { id: "coconutmangocooler35", name: "Coconut Cooler", by: "@cleanpourco", request: "coconut water pineapple juice lime juice sparkling water" },
  { id: "blueberrylemonade36", name: "Lemonade", by: "@shakerfiles", request: "lemon juice simple syrup sparkling water mint leaves" },
  { id: "spicedpearwater37", name: "Spiced Pear Water", by: "@sundownset", request: "pear juice cinnamon stick sparkling water lemon juice" },
  { id: "pineapplemintwater38", name: "Pineapple Mint Water", by: "@brightglass", request: "pineapple juice mint leaves sparkling water lime juice" },
  { id: "gingerpeachfizz39", name: "Ginger Peach Fizz", by: "@rootandsoda", request: "peach juice ginger ale lemon juice mint leaves" },
  { id: "limecoriandercooler40", name: "Lime Cooler", by: "@studio_rye", request: "lime juice mint leaves sparkling water simple syrup" },
  { id: "cucumberrosewater41", name: "Cucumber Rose Water", by: "@thecoolcompass", request: "cucumber ribbon grenadine sparkling water lime juice" },
  { id: "tomatobasilhydrator42", name: "Tomato Basil Hydrator", by: "@verdebar", request: "tomato juice basil leaves lemon juice salt celery salt" },
  { id: "grapeandrosemaryfizz43", name: "Rosemary Fizz", by: "@pourjournal", request: "apple juice rosemary sprig lemon juice sparkling water" },
  { id: "almonddateshake44", name: "Vanilla Cream Shake", by: "@littleblender", request: "heavy cream vanilla syrup strawberry simple syrup" },
  { id: "elderflowerlemonpress45", name: "Lemon Press", by: "@batchandbloom", request: "lemon juice thyme sprig club soda simple syrup" },
  { id: "papayalimecooler46", name: "Pineapple Lime Cooler", by: "@thesodalist", request: "pineapple juice lime juice mint leaves sparkling water" },
  { id: "cinnamonorangetea47", name: "Cinnamon Orange Tea", by: "@copperleaf", request: "brewed tea orange juice cinnamon stick honey syrup" },
  { id: "cucumbercoconutwater48", name: "Cucumber Coconut Water", by: "@citruslab", request: "cucumber ribbon coconut water lime juice mint leaves" },
  { id: "melonbasilwater49", name: "Basil Lime Water", by: "@the_mixmuse", request: "basil leaves lime juice sparkling water simple syrup" },
  { id: "lemonverbenacooler50", name: "Lemon Cooler", by: "@herbalhour", request: "lemon juice mint leaves sparkling water honey syrup" },
  { id: "strawberryoatsmoothie51", name: "Strawberry Cooler", by: "@glassworks", request: "strawberry coconut water lime juice honey syrup" },
  { id: "asparagusandpearjuice52", name: "Pear Juice", by: "@slowpourclub", request: "pear juice lemon juice sparkling water mint leaves" },
  { id: "cucumberfennelwater53", name: "Cucumber Water", by: "@saltandzest", request: "cucumber ribbon sparkling water lemon juice mint leaves" },
  { id: "sourcherrywater54", name: "Sour Cherry Water", by: "@quietbars", request: "cherry juice lemon juice sparkling water simple syrup" },
  { id: "rhubarbicedtea55", name: "Iced Tea", by: "@the_teahouse", request: "brewed tea lemon juice simple syrup" },
  { id: "bananaalmondrefresher56", name: "Vanilla Cream Soda", by: "@wellnesspours", request: "vanilla syrup club soda heavy cream simple syrup" },
  { id: "limeandcucumbertonic57", name: "Lime and Cucumber Tonic", by: "@midnightmixer", request: "lime juice cucumber ribbon tonic water mint leaves" },
  { id: "passionfruitwater58", name: "Passionfruit Water", by: "@gardenbar", request: "passion fruit juice sparkling water lime juice simple syrup" },
  { id: "mintlemonbarley59", name: "Mint Lemon Press", by: "@cleanpourco", request: "mint leaves lemon juice club soda honey syrup" },
  { id: "celeryapplepress60", name: "Apple Press", by: "@shakerfiles", request: "apple juice lemon juice ginger ale mint leaves" },
  { id: "coconutpeachwater61", name: "Coconut Peach Water", by: "@sundownset", request: "coconut water peach juice lime juice sparkling water" },
  { id: "cucumbersorrelcooler62", name: "Cucumber Cooler", by: "@brightglass", request: "cucumber ribbon apple juice lime juice sparkling water" },
  { id: "gingerturmericwater63", name: "Ginger Lime Water", by: "@rootandsoda", request: "ginger beer lime juice sparkling water" },
  { id: "watermelonbasilpress64", name: "Watermelon Basil Press", by: "@studio_rye", request: "watermelon juice basil leaves lime juice soda water" },
  { id: "applebeethydrator65", name: "Apple Hydrator", by: "@thecoolcompass", request: "apple juice lemon juice cucumber ribbon sparkling water" },
  { id: "lemonpoppywater66", name: "Lemon Water", by: "@verdebar", request: "lemon juice sparkling water honey syrup mint leaves" },
  { id: "mangococonutcooler67", name: "Pineapple Coconut Cooler", by: "@pourjournal", request: "pineapple juice coconut water lime juice sparkling water" },
  { id: "icedrooibosorange68", name: "Orange Tea", by: "@littleblender", request: "brewed tea orange juice lemon juice honey syrup" },
  { id: "pineapplecorianderpress69", name: "Pineapple Press", by: "@batchandbloom", request: "pineapple juice lime juice ginger ale mint leaves" },
  { id: "fennelapplewater70", name: "Apple Water", by: "@thesodalist", request: "apple juice sparkling water lemon juice mint leaves" },
  { id: "blueberrybananaoat71", name: "Cream Soda", by: "@copperleaf", request: "heavy cream club soda vanilla syrup" },
  { id: "basilsmash100", name: "Basil Smash", by: "@the_teahouse", request: "gin lemon juice simple syrup basil leaves" },
  { id: "spicedrumcider101", name: "Spiced Rum Cider", by: "@wellnesspours", request: "dark rum apple juice cinnamon stick lemon juice honey syrup" },
  { id: "cucumbergincooler102", name: "Cucumber Gin Cooler", by: "@midnightmixer", request: "gin cucumber ribbon lime juice soda water mint leaves" },
  { id: "mezcalpineapple103", name: "Mezcal Pineapple", by: "@gardenbar", request: "mezcal pineapple juice lime juice agave syrup chili powder" },
  { id: "aperolspritz104", name: "Aperol Spritz", by: "@cleanpourco", request: "aperol sparkling wine soda water orange peel" },
  { id: "whiskeyginger105", name: "Whiskey Ginger", by: "@shakerfiles", request: "bourbon ginger ale lime juice orange peel" },
  { id: "espressomartini106", name: "Espresso Martini", by: "@sundownset", request: "vodka coffee liqueur espresso simple syrup" },
  { id: "palomarosa107", name: "Paloma Rosa", by: "@brightglass", request: "tequila grapefruit juice lime juice soda water salt" },
  { id: "elderflowerginfizz108", name: "Elderflower Gin Fizz", by: "@rootandsoda", request: "gin elderflower liqueur lemon juice soda water" },
  { id: "rumcoconutcooler109", name: "Rum Coconut Cooler", by: "@studio_rye", request: "white rum coconut water pineapple juice lime juice" },
  { id: "vodkawatermelon110", name: "Vodka Watermelon", by: "@thecoolcompass", request: "vodka watermelon juice lime juice mint leaves" },
  { id: "negronisbagliato111", name: "Negroni Sbagliato", by: "@verdebar", request: "campari sweet vermouth sparkling wine orange peel" },
  { id: "bourbonpeachsmash112", name: "Bourbon Peach Smash", by: "@pourjournal", request: "bourbon peach juice lemon juice mint leaves" },
  { id: "cucumbervodkamartini113", name: "Cucumber Vodka Martini", by: "@littleblender", request: "vodka dry vermouth cucumber ribbon lemon wheel" },
  { id: "tequilasunrise114", name: "Tequila Sunrise", by: "@batchandbloom", request: "tequila orange juice grenadine lime juice" },
  { id: "ginbasilgimlet115", name: "Gin Basil Gimlet", by: "@thesodalist", request: "gin lime juice simple syrup basil leaves" },
  { id: "rumpom116", name: "Rum Pom", by: "@copperleaf", request: "white rum pomegranate juice lime juice grenadine" },
  { id: "mezcalcarrot117", name: "Mezcal Orange", by: "@citruslab", request: "mezcal orange juice lime juice agave syrup chili powder" },
  { id: "sloeginsoda118", name: "Raspberry Gin Soda", by: "@the_mixmuse", request: "gin raspberry liqueur soda water lemon juice" },
  { id: "whiskeysour119", name: "Whiskey Sour", by: "@herbalhour", request: "bourbon lemon juice simple syrup egg white aromatic bitters" },
  { id: "mojitotradicional120", name: "Mojito Tradicional", by: "@glassworks", request: "white rum lime juice simple syrup mint leaves soda water" },
  { id: "piscosour121", name: "Pisco Sour", by: "@slowpourclub", request: "pisco lime juice simple syrup egg white aromatic bitters" },
  { id: "ryehoneyhighball122", name: "Rye Honey Highball", by: "@saltandzest", request: "rye whiskey honey syrup lemon juice ginger ale" },
  { id: "cambadosgintonic123", name: "Cambados Gin Tonic", by: "@quietbars", request: "gin tonic water lime wedge" },
];

// One shared build: the planner reads the request with the bar list and the rules.
const communityDrink = (spec: CommunitySpec): Recipe => {
  const plan = planDrink(spec.request, CUSTOM_INGREDIENTS);
  if (!plan) throw new Error(`Community drink ${spec.id} has no ingredient.`);
  const guessed = plan.pours.filter((pour) => !pour.known);
  if (guessed.length) throw new Error(`Community drink ${spec.id} names ${guessed.map((pour) => pour.label).join(", ")} outside the bar list.`);
  const boozy = plan.pours.some(
    (pour) => pour.category === "liquors" || pour.category === "liqueurs" || pour.category === "wines",
  );
  const ing: Ingredient[] = plan.pours.map((pour) => {
    if (pour.category === "garnishes") return { n: pour.label, a: 1, u: "garnish", c: pour.color };
    if (pour.category === "bitters") return { n: pour.label, a: pour.amount, u: pour.amount === 1 ? "dash" : "dashes", c: pour.color };
    if (pour.category === "seasonings") return { n: pour.label, a: pour.amount, u: pour.amount === 1 ? "pinch" : "pinches", c: pour.color };
    return { n: pour.label, a: Math.round(pour.amount * 29.5735), u: "ml", c: pour.color };
  });
  return { id: spec.id, name: spec.name, na: !boozy, cat: "comm", by: spec.by, glass: plan.glass, ing, steps: plan.steps };
};

// The 100 drinks keep their own ids and names; their pours come from the builder.
const COMMUNITY_DRINKS: Recipe[] = COMMUNITY_SPECS.map(communityDrink);


export const RECIPES: Recipe[] = [
  ...COMMUNITY_DRINKS,
  {
    id: "dirtyclassiccola",
    name: "Dirty Classic Cola",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Cola", a: 240, u: "ml", c: "#5D3324" },
      { n: "Coconut cream", a: 30, u: "ml", c: "#EFE5C9" },
      { n: "Vanilla syrup", a: 15, u: "ml", c: "#D9C497" },
      { n: "Lime wedge", a: 1, u: "wedge" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the cola and vanilla syrup.",
      "Float the coconut cream on top, squeeze in the lime wedge, and stir gently.",
    ],
  },
  {
    id: "dirtycherrypeppersoda",
    name: "Dirty Cherry Pepper Soda",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Spiced cherry soda", a: 240, u: "ml", c: "#6A2331" },
      { n: "Heavy cream", a: 30, u: "ml", c: "#F3E7C9" },
      { n: "Coconut syrup", a: 15, u: "ml", c: "#EDE4CC" },
      { n: "Lime wedge", a: 1, u: "wedge" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Pack a tall glass with ice.",
      "Pour the spiced cherry soda and coconut syrup over the ice.",
      "Add the heavy cream and squeeze in fresh lime before a gentle stir.",
    ],
  },
  {
    id: "dirtylemonlimesoda",
    name: "Dirty Lemon-Lime Soda",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Lemon-lime soda", a: 240, u: "ml", c: "#D8E98A" },
      { n: "Coconut cream", a: 30, u: "ml", c: "#EFE5C9" },
      { n: "Strawberry syrup", a: 15, u: "ml", c: "#D94A55" },
      { n: "Lime wedge", a: 1, u: "wedge" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the lemon-lime soda and strawberry syrup.",
      "Top with coconut cream, squeeze in the lime wedge, and swirl lightly.",
    ],
  },
  {
    id: "dirtyrootbeer",
    name: "Dirty Root Beer",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Root beer", a: 240, u: "ml", c: "#633828" },
      { n: "Heavy cream", a: 30, u: "ml", c: "#F3E7C9" },
      { n: "Vanilla syrup", a: 15, u: "ml", c: "#D9C497" },
      { n: "Lime wedge", a: 1, u: "wedge" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the root beer and vanilla syrup slowly so the foam settles.",
      "Layer the heavy cream on top and squeeze the lime wedge in.",
    ],
  },
  {
    id: "dirtyorangesoda",
    name: "Dirty Orange Soda",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Orange soda", a: 240, u: "ml", c: "#F28C28" },
      { n: "Heavy cream", a: 30, u: "ml", c: "#F3E7C9" },
      { n: "Vanilla syrup", a: 15, u: "ml", c: "#D9C497" },
      { n: "Lime wedge", a: 1, u: "wedge" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Add the orange soda and vanilla syrup.",
      "Pour the heavy cream over the top and finish with a squeeze of lime.",
    ],
  },
  {
    id: "dirtycitrusfizz",
    name: "Dirty Citrus Fizz",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Citrus soda", a: 240, u: "ml", c: "#B7DF52" },
      { n: "Coconut cream", a: 30, u: "ml", c: "#EFE5C9" },
      { n: "Mango syrup", a: 15, u: "ml", c: "#F2A83B" },
      { n: "Lime wedge", a: 1, u: "wedge" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the citrus soda and mango syrup.",
      "Swirl in the coconut cream and squeeze the lime wedge over the top.",
    ],
  },
  {
    id: "dirtygingerale",
    name: "Dirty Ginger Ale",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Ginger ale", a: 240, u: "ml", c: "#D7B36A" },
      { n: "Coconut cream", a: 30, u: "ml", c: "#EFE5C9" },
      { n: "Peach syrup", a: 15, u: "ml", c: "#F3AC82" },
      { n: "Lime wedge", a: 1, u: "wedge" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the ginger ale and peach syrup.",
      "Add the coconut cream, squeeze in the lime wedge, and stir once.",
    ],
  },
  {
    id: "dirtycherrycola",
    name: "Dirty Cherry Cola",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Cherry cola", a: 240, u: "ml", c: "#7A2034" },
      { n: "Heavy cream", a: 30, u: "ml", c: "#F3E7C9" },
      { n: "Grenadine", a: 15, u: "ml", c: "#C8203A" },
      { n: "Lime wedge", a: 1, u: "wedge" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the cherry cola and grenadine.",
      "Float the heavy cream on top and squeeze the lime wedge in.",
    ],
  },
  {
    id: "dirtycreamsoda",
    name: "Dirty Cream Soda",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Cream soda", a: 240, u: "ml", c: "#E6C785" },
      { n: "Heavy cream", a: 30, u: "ml", c: "#F3E7C9" },
      { n: "Caramel syrup", a: 15, u: "ml", c: "#B97336" },
      { n: "Lime wedge", a: 1, u: "wedge" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the cream soda and caramel syrup.",
      "Top with heavy cream, squeeze in fresh lime, and stir gently.",
    ],
  },
  {
    id: "dirtygrapesoda",
    name: "Dirty Grape Soda",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Grape soda", a: 240, u: "ml", c: "#7A489C" },
      { n: "Heavy cream", a: 30, u: "ml", c: "#F3E7C9" },
      { n: "Vanilla syrup", a: 15, u: "ml", c: "#D9C497" },
      { n: "Lime wedge", a: 1, u: "wedge" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the grape soda and vanilla syrup.",
      "Add the heavy cream and a squeeze of lime, then stir gently.",
    ],
  },
  // The ten juices that come with the free app. Like the sodas, they stay in the book.
  {
    id: "juiceorange",
    name: "Orange Sunrise Juice",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Orange juice", a: 180, u: "ml", c: "#F59A1B" },
      { n: "Carrot juice", a: 60, u: "ml", c: "#E8722C" },
      { n: "Lemon juice", a: 15, u: "ml", c: "#E8D25F" },
      { n: "Orange peel", a: 1, u: "strip" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the orange juice, carrot juice and lemon juice.",
      "Stir once, then twist the orange peel over the drink and drop it in.",
    ],
  },
  {
    id: "juicegarden",
    name: "Green Garden Juice",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Cucumber juice", a: 120, u: "ml", c: "#7FB069" },
      { n: "Apple juice", a: 90, u: "ml", c: "#D9C46B" },
      { n: "Lemon juice", a: 15, u: "ml", c: "#E8D25F" },
      { n: "Spinach", a: 6, u: "leaves" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the cucumber juice, apple juice and lemon juice.",
      "Press the spinach leaves gently, add them to the glass and stir once.",
    ],
  },
  {
    id: "juicewatermelon",
    name: "Watermelon Wave Juice",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Watermelon juice", a: 200, u: "ml", c: "#E8556D" },
      { n: "Lime juice", a: 15, u: "ml", c: "#9BCB3C" },
      { n: "Mint", a: 4, u: "leaves" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the watermelon juice and lime juice.",
      "Clap the mint over the glass, drop it in and stir once.",
    ],
  },
  {
    id: "juicepineapple",
    name: "Pineapple Punch Juice",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Pineapple juice", a: 180, u: "ml", c: "#EFC94C" },
      { n: "Lime juice", a: 20, u: "ml", c: "#9BCB3C" },
      { n: "Mint", a: 4, u: "leaves" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the pineapple juice and lime juice.",
      "Press the mint, add it to the glass and stir well.",
    ],
  },
  {
    id: "juicebeet",
    name: "Apple Beet Glow Juice",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Apple juice", a: 140, u: "ml", c: "#D9C46B" },
      { n: "Beetroot juice", a: 60, u: "ml", c: "#A62A55" },
      { n: "Lemon juice", a: 15, u: "ml", c: "#E8D25F" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the beetroot juice and the apple juice.",
      "Add the lemon juice and stir so the colours mix.",
    ],
  },
  {
    id: "juicegrapefruit",
    name: "Citrus Grove Juice",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Grapefruit juice", a: 150, u: "ml", c: "#F0755C" },
      { n: "Orange juice", a: 80, u: "ml", c: "#F59A1B" },
      { n: "Lime juice", a: 10, u: "ml", c: "#9BCB3C" },
      { n: "Orange peel", a: 1, u: "strip" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the grapefruit juice, orange juice and lime juice.",
      "Twist the orange peel over the top and stir once.",
    ],
  },
  {
    id: "juicemango",
    name: "Mango Sunrise Juice",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Mango juice", a: 160, u: "ml", c: "#F2A83B" },
      { n: "Orange juice", a: 80, u: "ml", c: "#F59A1B" },
      { n: "Lime juice", a: 15, u: "ml", c: "#9BCB3C" },
      { n: "Lime wedge", a: 1, u: "wedge" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the mango juice, orange juice and lime juice.",
      "Stir gently and set the lime wedge on the rim.",
    ],
  },
  {
    id: "juiceberry",
    name: "Berry Bright Juice",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Cranberry juice", a: 140, u: "ml", c: "#C8203A" },
      { n: "Apple juice", a: 90, u: "ml", c: "#D9C46B" },
      { n: "Lime juice", a: 15, u: "ml", c: "#9BCB3C" },
      { n: "Lime wedge", a: 1, u: "wedge" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the cranberry juice and apple juice.",
      "Squeeze in the lime juice, stir and serve.",
    ],
  },
  {
    id: "juicepeachpear",
    name: "Peach Pear Press",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Peach juice", a: 150, u: "ml", c: "#F3AC82" },
      { n: "Pear juice", a: 90, u: "ml", c: "#DCE08A" },
      { n: "Lemon juice", a: 10, u: "ml", c: "#E8D25F" },
      { n: "Lemon wheel", a: 1, u: "wheel" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the peach juice and pear juice.",
      "Add the lemon juice, stir once and set the lemon wheel on the rim.",
    ],
  },
  {
    id: "juicecarrotginger",
    name: "Carrot Ginger Zing",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Carrot juice", a: 160, u: "ml", c: "#E8722C" },
      { n: "Apple juice", a: 80, u: "ml", c: "#D9C46B" },
      { n: "Ginger", a: 10, u: "g" },
      { n: "Lemon juice", a: 15, u: "ml", c: "#E8D25F" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the carrot juice, apple juice and lemon juice.",
      "Grate the ginger into the glass and stir well.",
    ],
  },
  // The ten sweet drinks that come with the free app. Like the sodas and juices, they stay.
  {
    id: "creamchocolate",
    name: "Cocoa Cream Sip",
    na: true,
    free: true,
    glass: "Mug",
    ing: [
      { n: "Heavy cream", a: 110, u: "ml", c: "#F3E7C9" },
      { n: "Chocolate syrup", a: 40, u: "ml", c: "#4A2A1B" },
      { n: "Vanilla syrup", a: 15, u: "ml", c: "#D9C497" },
      { n: "Cocoa powder", a: 1, u: "tsp" },
      { n: "Ice", a: 1, u: "cup", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a mug with ice.",
      "Pour in the chocolate syrup and vanilla syrup.",
      "Add the heavy cream and dust the cocoa powder over the top.",
    ],
  },
  {
    id: "creamcaramel",
    name: "Caramel Cream Chill",
    na: true,
    free: true,
    glass: "Rocks glass",
    ing: [
      { n: "Heavy cream", a: 120, u: "ml", c: "#F3E7C9" },
      { n: "Caramel syrup", a: 40, u: "ml", c: "#B97336" },
      { n: "Vanilla syrup", a: 10, u: "ml", c: "#D9C497" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a rocks glass with ice.",
      "Pour in the caramel syrup and vanilla syrup.",
      "Float the heavy cream on top and stir once.",
    ],
  },
  {
    id: "creamstrawberry",
    name: "Strawberry Cream Sip",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Strawberry syrup", a: 40, u: "ml", c: "#D94A55" },
      { n: "Heavy cream", a: 100, u: "ml", c: "#F3E7C9" },
      { n: "Condensed milk", a: 30, u: "ml", c: "#F6EFD6" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the strawberry syrup and condensed milk.",
      "Add the heavy cream and stir gently.",
    ],
  },
  {
    id: "creambanana",
    name: "Banana Cream Sip",
    na: true,
    free: true,
    glass: "Mug",
    ing: [
      { n: "Banana puree", a: 80, u: "ml", c: "#F2D06B" },
      { n: "Heavy cream", a: 100, u: "ml", c: "#F3E7C9" },
      { n: "Vanilla syrup", a: 15, u: "ml", c: "#D9C497" },
      { n: "Ice", a: 1, u: "cup", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a mug with ice.",
      "Add the banana puree and vanilla syrup.",
      "Pour in the heavy cream and stir well.",
    ],
  },
  {
    id: "creampeach",
    name: "Peach Cream Cooler",
    na: true,
    free: true,
    glass: "Rocks glass",
    ing: [
      { n: "Peach syrup", a: 40, u: "ml", c: "#F3AC82" },
      { n: "Half-and-half", a: 100, u: "ml", c: "#F7F0DC" },
      { n: "Vanilla syrup", a: 10, u: "ml", c: "#D9C497" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a rocks glass with ice.",
      "Pour in the peach syrup and vanilla syrup.",
      "Top with the half-and-half and stir once.",
    ],
  },
  {
    id: "creamraspberry",
    name: "Raspberry Cream Sip",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Raspberry syrup", a: 40, u: "ml", c: "#C8203A" },
      { n: "Heavy cream", a: 100, u: "ml", c: "#F3E7C9" },
      { n: "Condensed milk", a: 25, u: "ml", c: "#F6EFD6" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the raspberry syrup and condensed milk.",
      "Add the heavy cream and stir gently.",
    ],
  },
  {
    id: "creammaple",
    name: "Maple Cream Sip",
    na: true,
    free: true,
    glass: "Mug",
    ing: [
      { n: "Maple syrup", a: 40, u: "ml", c: "#A9682A" },
      { n: "Heavy cream", a: 110, u: "ml", c: "#F3E7C9" },
      { n: "Vanilla syrup", a: 10, u: "ml", c: "#D9C497" },
      { n: "Ice", a: 1, u: "cup", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a mug with ice.",
      "Pour in the maple syrup and vanilla syrup.",
      "Add the heavy cream and stir once.",
    ],
  },
  {
    id: "creamhazelnut",
    name: "Hazelnut Cream Sip",
    na: true,
    free: true,
    glass: "Rocks glass",
    ing: [
      { n: "Hazelnut syrup", a: 40, u: "ml", c: "#B5834E" },
      { n: "Half-and-half", a: 110, u: "ml", c: "#F7F0DC" },
      { n: "Vanilla syrup", a: 10, u: "ml", c: "#D9C497" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a rocks glass with ice.",
      "Pour in the hazelnut syrup and vanilla syrup.",
      "Top with the half-and-half and stir once.",
    ],
  },
  {
    id: "creamcoconut",
    name: "Coconut Cream Dream",
    na: true,
    free: true,
    glass: "Tall glass",
    ing: [
      { n: "Coconut cream", a: 90, u: "ml", c: "#EFE5C9" },
      { n: "Condensed milk", a: 30, u: "ml", c: "#F6EFD6" },
      { n: "Vanilla syrup", a: 15, u: "ml", c: "#D9C497" },
      { n: "Mint", a: 4, u: "leaves" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the coconut cream, condensed milk and vanilla syrup.",
      "Stir well and press the mint over the top.",
    ],
  },
  {
    id: "creamhoney",
    name: "Honey Vanilla Cream",
    na: true,
    free: true,
    glass: "Mug",
    ing: [
      { n: "Honey", a: 30, u: "ml", c: "#E0A82E" },
      { n: "Vanilla syrup", a: 20, u: "ml", c: "#D9C497" },
      { n: "Heavy cream", a: 110, u: "ml", c: "#F3E7C9" },
      { n: "Ice", a: 1, u: "cup", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a mug with ice.",
      "Stir the honey and vanilla syrup into the glass.",
      "Add the heavy cream and stir until it is even.",
    ],
  },
  // The ten healthy drinks that come with the free app, for every age and walk of life.
  {
    id: "kidsgrow",
    name: "Growing Bones Smoothie",
    na: true,
    free: true,
    tag: "For kids",
    glass: "Mug",
    ing: [
      { n: "Milk", a: 180, u: "ml", c: "#F7F0DC" },
      { n: "Yogurt", a: 80, u: "ml", c: "#FBF7EA" },
      { n: "Banana", a: 1, u: "banana", c: "#F2D06B" },
      { n: "Oats", a: 20, u: "g" },
      { n: "Cinnamon", a: 1, u: "pinch" },
    ],
    steps: [
      "Pour the milk and yogurt into a mug.",
      "Mash the banana and stir it in with the oats.",
      "Dust the cinnamon over the top and serve.",
    ],
  },
  {
    id: "kidsiron",
    name: "Iron Garden Blend",
    na: true,
    free: true,
    tag: "For kids",
    glass: "Tall glass",
    ing: [
      { n: "Water", a: 150, u: "ml", c: "#B9E7F2" },
      { n: "Spinach", a: 1, u: "handful" },
      { n: "Orange", a: 1, u: "orange", c: "#F59A1B" },
      { n: "Pumpkin seeds", a: 15, u: "g" },
      { n: "Oats", a: 15, u: "g" },
    ],
    steps: [
      "Blend the water, spinach and orange until smooth.",
      "Pour it into a tall glass over ice.",
      "Stir in the pumpkin seeds and oats.",
    ],
  },
  {
    id: "kidscalcium",
    name: "Sunny Calcium Cooler",
    na: true,
    free: true,
    tag: "For kids",
    glass: "Tall glass",
    ing: [
      { n: "Milk", a: 180, u: "ml", c: "#F7F0DC" },
      { n: "Yogurt", a: 60, u: "ml", c: "#FBF7EA" },
      { n: "Strawberries", a: 4, u: "strawberries", c: "#D94A55" },
      { n: "Sesame seeds", a: 10, u: "g" },
      { n: "Ice", a: 1, u: "cup", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the milk and yogurt.",
      "Add the strawberries and sesame seeds and stir once.",
    ],
  },
  {
    id: "womencycle",
    name: "Cycle Comfort Tonic",
    na: true,
    free: true,
    tag: "For women",
    glass: "Mug",
    ing: [
      { n: "Ginger tea", a: 200, u: "ml", c: "#D7B36A" },
      { n: "Water", a: 100, u: "ml", c: "#B9E7F2" },
      { n: "Honey", a: 15, u: "ml", c: "#E0A82E" },
      { n: "Lemon", a: 0.5, u: "lemon", c: "#F6E36B" },
      { n: "Flaxseed", a: 10, u: "g" },
      { n: "Turmeric", a: 1, u: "pinch" },
    ],
    steps: [
      "Steep the ginger tea in the hot water for 4 minutes.",
      "Stir in the honey and turmeric.",
      "Squeeze in the lemon and sprinkle the flaxseed on top.",
    ],
  },
  {
    id: "womeniron",
    name: "Iron Bloom Tonic",
    na: true,
    free: true,
    tag: "For women",
    glass: "Tall glass",
    ing: [
      { n: "Beetroot", a: 80, u: "g", c: "#A62A55" },
      { n: "Water", a: 200, u: "ml", c: "#B9E7F2" },
      { n: "Orange", a: 1, u: "orange", c: "#F59A1B" },
      { n: "Lemon", a: 0.5, u: "lemon", c: "#F6E36B" },
      { n: "Pumpkin seeds", a: 15, u: "g" },
      { n: "Parsley", a: 1, u: "handful" },
    ],
    steps: [
      "Blend the beetroot, water, orange and lemon until smooth.",
      "Stir in the parsley and pour the drink into a tall glass.",
      "Top with the pumpkin seeds.",
    ],
  },
  {
    id: "womenbalance",
    name: "Spearmint Balance Brew",
    na: true,
    free: true,
    tag: "For women",
    glass: "Mug",
    ing: [
      { n: "Spearmint tea", a: 200, u: "ml", c: "#BEE3C8" },
      { n: "Water", a: 100, u: "ml", c: "#B9E7F2" },
      { n: "Flaxseed", a: 10, u: "g" },
      { n: "Lemon", a: 0.5, u: "lemon", c: "#F6E36B" },
      { n: "Mint", a: 4, u: "leaves" },
    ],
    steps: [
      "Steep the spearmint tea in the hot water for 5 minutes.",
      "Squeeze in the lemon and stir.",
      "Sprinkle the flaxseed over the top and add the mint.",
    ],
  },
  {
    id: "menzinc",
    name: "Zinc Strength Tonic",
    na: true,
    free: true,
    tag: "For men",
    glass: "Tall glass",
    ing: [
      { n: "Water", a: 200, u: "ml", c: "#B9E7F2" },
      { n: "Pumpkin seeds", a: 20, u: "g" },
      { n: "Sesame seeds", a: 10, u: "g" },
      { n: "Spinach", a: 1, u: "handful" },
      { n: "Lemon", a: 0.5, u: "lemon", c: "#F6E36B" },
      { n: "Ginger", a: 10, u: "g" },
    ],
    steps: [
      "Blend the water, spinach and ginger until smooth.",
      "Pour it into a tall glass over ice.",
      "Squeeze in the lemon and stir in both seeds.",
    ],
  },
  {
    id: "menbeet",
    name: "Beet Strength Brew",
    na: true,
    free: true,
    tag: "For men",
    glass: "Mug",
    ing: [
      { n: "Beetroot", a: 80, u: "g", c: "#A62A55" },
      { n: "Water", a: 200, u: "ml", c: "#B9E7F2" },
      { n: "Pomegranate seeds", a: 20, u: "g", c: "#C8203A" },
      { n: "Ginger", a: 10, u: "g" },
      { n: "Lemon", a: 0.5, u: "lemon", c: "#F6E36B" },
    ],
    steps: [
      "Simmer the beetroot and ginger in the water for 5 minutes.",
      "Strain the drink into a mug.",
      "Add the pomegranate seeds and a squeeze of lemon.",
    ],
  },
  {
    id: "dailygreen",
    name: "Daily Green Hydrator",
    na: true,
    free: true,
    tag: "For everyone",
    glass: "Tall glass",
    ing: [
      { n: "Water", a: 250, u: "ml", c: "#B9E7F2" },
      { n: "Cucumber", a: 4, u: "slices", c: "#7FB069" },
      { n: "Spinach", a: 1, u: "handful" },
      { n: "Lemon", a: 0.5, u: "lemon", c: "#F6E36B" },
      { n: "Mint", a: 4, u: "leaves" },
      { n: "Ice", a: 2, u: "cups", c: "#B9E7F2" },
    ],
    steps: [
      "Fill a tall glass with ice and water.",
      "Add the cucumber slices, spinach and lemon.",
      "Press the mint, drop it in and stir once.",
    ],
  },
  {
    id: "sunriseorange",
    name: "Sunrise Orange Cooler",
    na: true,
    free: true,
    tag: "For everyone",
    glass: "Tall glass",
    ing: [
      { n: "Water", a: 200, u: "ml", c: "#B9E7F2" },
      { n: "Orange", a: 1, u: "orange", c: "#F59A1B" },
      { n: "Carrot", a: 1, u: "carrot", c: "#E8722C" },
      { n: "Lemon", a: 0.5, u: "lemon", c: "#F6E36B" },
      { n: "Ginger", a: 10, u: "g" },
      { n: "Ice", a: 1, u: "cup", c: "#B9E7F2" },
    ],
    steps: [
      "Blend the water, orange, carrot and ginger until smooth.",
      "Squeeze in the lemon and pour over ice in a tall glass.",
      "Stir once and serve.",
    ],
  },
  // Seasonal drinks: ten for each window of the year. The date picks the window.
  {
    id: "festivefrostedfizz",
    name: "Frosted Cranberry Fizz",
    na: true,
    seasonal: "festive",
    glass: "Wine glass",
    ing: [
      { n: "Cranberry juice", a: 100, u: "ml" },
      { n: "Apple juice", a: 60, u: "ml" },
      { n: "Sparkling water", a: 80, u: "ml" },
      { n: "Lime juice", a: 10, u: "ml" },
      { n: "Rosemary sprig", a: 1, u: "sprig" },
    ],
    steps: [
      "Pour the cranberry, apple and lime juice into a chilled wine glass.",
      "Top with the sparkling water.",
      "Add the rosemary sprig and serve.",
    ],
  },
  {
    id: "festivechristmasmorning",
    name: "Christmas Morning Punch",
    na: true,
    seasonal: "festive",
    glass: "Tall glass",
    ing: [
      { n: "Orange juice", a: 100, u: "ml" },
      { n: "Cranberry juice", a: 80, u: "ml" },
      { n: "Apple juice", a: 60, u: "ml" },
      { n: "Sparkling water", a: 60, u: "ml" },
      { n: "Cinnamon stick", a: 1, u: "stick" },
    ],
    steps: [
      "Pour the three juices over ice in a tall glass.",
      "Top with the sparkling water.",
      "Add the cinnamon stick and stir once.",
    ],
  },
  {
    id: "festivemistletoelemonade",
    name: "Mistletoe Lemonade",
    na: true,
    seasonal: "festive",
    glass: "Tall glass",
    ing: [
      { n: "Lemon juice", a: 30, u: "ml" },
      { n: "Cranberry juice", a: 60, u: "ml" },
      { n: "Simple syrup", a: 15, u: "ml" },
      { n: "Soda water", a: 100, u: "ml" },
      { n: "Mint leaves", a: 4, u: "leaves" },
    ],
    steps: [
      "Stir the lemon juice, cranberry juice and syrup in a tall glass.",
      "Add ice and the mint leaves.",
      "Top with soda water and serve.",
    ],
  },
  {
    id: "festivewinterpear",
    name: "Winter Pear Tonic",
    na: true,
    seasonal: "festive",
    glass: "Wine glass",
    ing: [
      { n: "Pear juice", a: 120, u: "ml" },
      { n: "Tonic water", a: 80, u: "ml" },
      { n: "Lemon juice", a: 10, u: "ml" },
      { n: "Rosemary sprig", a: 1, u: "sprig" },
    ],
    steps: [
      "Pour the pear and lemon juice over ice.",
      "Top with tonic water.",
      "Add the rosemary sprig and serve.",
    ],
  },
  {
    id: "festivesnowfallcream",
    name: "Snowfall Cream Soda",
    na: true,
    seasonal: "festive",
    glass: "Tall glass",
    ing: [
      { n: "Club soda", a: 150, u: "ml" },
      { n: "Heavy cream", a: 30, u: "ml" },
      { n: "Vanilla syrup", a: 20, u: "ml" },
      { n: "Nutmeg", a: 1, u: "pinch" },
    ],
    steps: [
      "Fill a tall glass with ice and add the vanilla syrup.",
      "Pour in the club soda.",
      "Float the cream on top and add the nutmeg.",
    ],
  },
  {
    id: "festivespicedapple",
    name: "Spiced Apple Sparkler",
    na: true,
    seasonal: "festive",
    glass: "Highball glass",
    ing: [
      { n: "Apple juice", a: 120, u: "ml" },
      { n: "Ginger ale", a: 80, u: "ml" },
      { n: "Lemon juice", a: 10, u: "ml" },
      { n: "Cinnamon", a: 1, u: "pinch" },
      { n: "Orange peel", a: 1, u: "strip" },
    ],
    steps: [
      "Pour the apple and lemon juice over ice.",
      "Add the ginger ale and stir once.",
      "Add the cinnamon and the orange peel.",
    ],
  },
  {
    id: "festivepomegranatesnow",
    name: "Pomegranate Snow",
    na: true,
    seasonal: "festive",
    glass: "Rocks glass",
    ing: [
      { n: "Pomegranate juice", a: 100, u: "ml" },
      { n: "Lemon-lime soda", a: 80, u: "ml" },
      { n: "Lime juice", a: 10, u: "ml" },
      { n: "Mint sprig", a: 1, u: "sprig" },
    ],
    steps: [
      "Fill a rocks glass with ice and add the pomegranate and lime juice.",
      "Top with the lemon-lime soda.",
      "Add the mint sprig and serve.",
    ],
  },
  {
    id: "festivereindeer",
    name: "Reindeer Fizz",
    na: true,
    seasonal: "festive",
    glass: "Highball glass",
    ing: [
      { n: "Ginger beer", a: 150, u: "ml" },
      { n: "Cranberry juice", a: 40, u: "ml" },
      { n: "Lime juice", a: 10, u: "ml" },
      { n: "Cinnamon", a: 1, u: "pinch" },
    ],
    steps: [
      "Pour the cranberry and lime juice over ice.",
      "Top with ginger beer.",
      "Add the cinnamon and stir once.",
    ],
  },
  {
    id: "festivehearthsiderum",
    name: "Hearthside Rum",
    na: false,
    seasonal: "festive",
    glass: "Mug",
    ing: [
      { n: "Dark rum", a: 40, u: "ml" },
      { n: "Apple juice", a: 120, u: "ml" },
      { n: "Maple syrup", a: 10, u: "ml" },
      { n: "Lemon juice", a: 10, u: "ml" },
      { n: "Cinnamon stick", a: 1, u: "stick" },
    ],
    steps: [
      "Warm the apple juice with the maple syrup and cinnamon.",
      "Pour into a mug and add the rum and lemon juice.",
      "Stir once and serve warm.",
    ],
  },
  {
    id: "festivewintergin",
    name: "Winter Gin Fizz",
    na: false,
    seasonal: "festive",
    glass: "Highball glass",
    ing: [
      { n: "Gin", a: 40, u: "ml" },
      { n: "Cranberry juice", a: 50, u: "ml" },
      { n: "Lemon juice", a: 20, u: "ml" },
      { n: "Simple syrup", a: 10, u: "ml" },
      { n: "Soda water", a: 60, u: "ml" },
    ],
    steps: [
      "Shake the gin, cranberry, lemon and syrup with ice.",
      "Strain into a highball glass over ice.",
      "Top with soda water.",
    ],
  },
  {
    id: "valentinerose",
    name: "Rose Petal Spritz",
    na: true,
    seasonal: "valentine",
    glass: "Flute",
    ing: [
      { n: "Rose water", a: 5, u: "ml" },
      { n: "Sparkling water", a: 150, u: "ml" },
      { n: "Lemon juice", a: 15, u: "ml" },
      { n: "Raspberry syrup", a: 15, u: "ml" },
    ],
    steps: [
      "Stir the rose water, lemon juice and raspberry syrup in a flute.",
      "Top with the sparkling water.",
      "Stir once and serve cold.",
    ],
  },
  {
    id: "valentinestrawberry",
    name: "Strawberry Kiss",
    na: true,
    seasonal: "valentine",
    glass: "Coupe",
    ing: [
      { n: "Strawberry puree", a: 60, u: "ml" },
      { n: "Lemonade", a: 120, u: "ml" },
      { n: "Mint", a: 4, u: "leaves" },
    ],
    steps: [
      "Press the mint in the bottom of a shaker.",
      "Add the strawberry puree and lemonade with ice and shake.",
      "Strain into a coupe and serve.",
    ],
  },
  {
    id: "valentineraspberry",
    name: "Raspberry Fizz",
    na: true,
    seasonal: "valentine",
    glass: "Flute",
    ing: [
      { n: "Raspberry syrup", a: 20, u: "ml" },
      { n: "Soda water", a: 150, u: "ml" },
      { n: "Lemon juice", a: 15, u: "ml" },
    ],
    steps: [
      "Pour the raspberry syrup and lemon juice into a flute.",
      "Top with the soda water.",
      "Stir once and serve.",
    ],
  },
  {
    id: "valentinegrapefruit",
    name: "Pink Grapefruit Cooler",
    na: true,
    seasonal: "valentine",
    glass: "Tall glass",
    ing: [
      { n: "Grapefruit juice", a: 120, u: "ml" },
      { n: "Tonic water", a: 90, u: "ml" },
      { n: "Honey", a: 10, u: "ml" },
      { n: "Rosemary", a: 1, u: "sprig" },
    ],
    steps: [
      "Stir the honey into the grapefruit juice.",
      "Fill a tall glass with ice and pour in the juice.",
      "Top with tonic water and add the rosemary.",
    ],
  },
  {
    id: "valentinecherry",
    name: "Cherry Blossom Soda",
    na: true,
    seasonal: "valentine",
    glass: "Tall glass",
    ing: [
      { n: "Cherry juice", a: 100, u: "ml" },
      { n: "Ginger ale", a: 100, u: "ml" },
      { n: "Lime juice", a: 15, u: "ml" },
    ],
    steps: [
      "Pour the cherry juice and lime juice over ice.",
      "Top with the ginger ale.",
      "Stir once and serve.",
    ],
  },
  {
    id: "valentinechocolateshake",
    name: "Chocolate Cherry Shake",
    na: true,
    seasonal: "valentine",
    glass: "Tall glass",
    ing: [
      { n: "Whole milk", a: 120, u: "ml" },
      { n: "Cocoa powder", a: 8, u: "g" },
      { n: "Cherry juice", a: 40, u: "ml" },
      { n: "Vanilla ice cream", a: 80, u: "g" },
    ],
    steps: [
      "Blend the milk, cocoa, cherry juice and ice cream until smooth.",
      "Pour into a tall glass.",
      "Serve at once with a straw.",
    ],
  },
  {
    id: "valentinelemonade",
    name: "Love Letter Lemonade",
    na: true,
    seasonal: "valentine",
    glass: "Tall glass",
    ing: [
      { n: "Lemonade", a: 150, u: "ml" },
      { n: "Raspberry syrup", a: 15, u: "ml" },
      { n: "Rose water", a: 3, u: "ml" },
    ],
    steps: [
      "Stir the raspberry syrup and rose water into the lemonade.",
      "Fill a tall glass with ice and pour it in.",
      "Stir once and serve.",
    ],
  },
  {
    id: "valentinebellini",
    name: "Blush Bellini",
    na: false,
    seasonal: "valentine",
    glass: "Flute",
    ing: [
      { n: "Prosecco", a: 100, u: "ml" },
      { n: "Peach nectar", a: 50, u: "ml" },
      { n: "Raspberry syrup", a: 10, u: "ml" },
    ],
    steps: [
      "Pour the peach nectar and raspberry syrup into a flute.",
      "Add the prosecco slowly.",
      "Stir once and serve cold.",
    ],
  },
  {
    id: "valentinemartini",
    name: "Valentine Martini",
    na: false,
    seasonal: "valentine",
    glass: "Coupe",
    ing: [
      { n: "Vodka", a: 45, u: "ml" },
      { n: "Raspberry syrup", a: 15, u: "ml" },
      { n: "Lemon juice", a: 15, u: "ml" },
      { n: "Rose water", a: 2, u: "dashes" },
    ],
    steps: [
      "Shake the vodka, raspberry syrup, lemon juice and rose water with ice.",
      "Strain into a chilled coupe.",
      "Serve at once.",
    ],
  },
  {
    id: "valentinesangria",
    name: "Sweetheart Sangria",
    na: false,
    seasonal: "valentine",
    glass: "Wine glass",
    ing: [
      { n: "Rose wine", a: 120, u: "ml" },
      { n: "Strawberry puree", a: 40, u: "ml" },
      { n: "Orange juice", a: 40, u: "ml" },
      { n: "Simple syrup", a: 10, u: "ml" },
    ],
    steps: [
      "Stir the wine, strawberry puree, orange juice and syrup in a jug.",
      "Chill for ten minutes.",
      "Pour into a wine glass over ice.",
    ],
  },
  {
    id: "springlilac",
    name: "Lilac Lemonade",
    na: true,
    seasonal: "spring",
    glass: "Tall glass",
    ing: [
      { n: "Lemonade", a: 150, u: "ml" },
      { n: "Lavender syrup", a: 15, u: "ml" },
      { n: "Soda water", a: 50, u: "ml" },
    ],
    steps: [
      "Stir the lavender syrup into the lemonade.",
      "Fill a tall glass with ice and pour it in.",
      "Top with soda water and stir once.",
    ],
  },
  {
    id: "springhoneydew",
    name: "Honeydew Cooler",
    na: true,
    seasonal: "spring",
    glass: "Tall glass",
    ing: [
      { n: "Honeydew juice", a: 140, u: "ml" },
      { n: "Lime juice", a: 15, u: "ml" },
      { n: "Mint", a: 4, u: "leaves" },
      { n: "Sparkling water", a: 60, u: "ml" },
    ],
    steps: [
      "Press the mint in the bottom of a glass.",
      "Add the honeydew juice, lime juice and ice.",
      "Top with sparkling water and stir once.",
    ],
  },
  {
    id: "springchamomile",
    name: "Chamomile Spritz",
    na: true,
    seasonal: "spring",
    glass: "Wine glass",
    ing: [
      { n: "Chamomile tea", a: 120, u: "ml" },
      { n: "Honey", a: 10, u: "ml" },
      { n: "Lemon juice", a: 15, u: "ml" },
      { n: "Soda water", a: 60, u: "ml" },
    ],
    steps: [
      "Stir the honey into the warm tea until it dissolves.",
      "Add the lemon juice and chill.",
      "Pour over ice in a wine glass and top with soda water.",
    ],
  },
  {
    id: "springrhubarb",
    name: "Rhubarb Fizz",
    na: true,
    seasonal: "spring",
    glass: "Flute",
    ing: [
      { n: "Rhubarb syrup", a: 30, u: "ml" },
      { n: "Soda water", a: 150, u: "ml" },
      { n: "Lemon juice", a: 10, u: "ml" },
    ],
    steps: [
      "Pour the rhubarb syrup and lemon juice into a flute.",
      "Top with soda water.",
      "Stir once and serve.",
    ],
  },
  {
    id: "springcarrot",
    name: "Carrot Ginger Refresher",
    na: true,
    seasonal: "spring",
    glass: "Tall glass",
    ing: [
      { n: "Carrot juice", a: 120, u: "ml" },
      { n: "Orange juice", a: 60, u: "ml" },
      { n: "Ginger", a: 8, u: "g" },
      { n: "Sparkling water", a: 40, u: "ml" },
    ],
    steps: [
      "Grate the ginger into a glass.",
      "Add the carrot juice, orange juice and ice.",
      "Top with sparkling water and stir well.",
    ],
  },
  {
    id: "springapricot",
    name: "Apricot Blossom",
    na: true,
    seasonal: "spring",
    glass: "Wine glass",
    ing: [
      { n: "Apricot nectar", a: 120, u: "ml" },
      { n: "Lemon juice", a: 15, u: "ml" },
      { n: "Tonic water", a: 80, u: "ml" },
      { n: "Thyme", a: 1, u: "sprig" },
    ],
    steps: [
      "Pour the apricot nectar and lemon juice over ice.",
      "Top with tonic water.",
      "Add the thyme and stir once.",
    ],
  },
  {
    id: "springgarden",
    name: "Spring Garden Punch",
    na: true,
    seasonal: "spring",
    glass: "Tall glass",
    ing: [
      { n: "White grape juice", a: 120, u: "ml" },
      { n: "Cucumber juice", a: 60, u: "ml" },
      { n: "Mint", a: 5, u: "leaves" },
      { n: "Lime juice", a: 15, u: "ml" },
    ],
    steps: [
      "Press the mint with the lime juice in a glass.",
      "Add the grape and cucumber juice with ice.",
      "Stir well and serve.",
    ],
  },
  {
    id: "springelderflower",
    name: "Elderflower Spritz",
    na: false,
    seasonal: "spring",
    glass: "Flute",
    ing: [
      { n: "Prosecco", a: 100, u: "ml" },
      { n: "Elderflower cordial", a: 20, u: "ml" },
      { n: "Soda water", a: 50, u: "ml" },
      { n: "Lemon peel", a: 1, u: "strip" },
    ],
    steps: [
      "Pour the elderflower cordial into a flute.",
      "Add the prosecco, then the soda water.",
      "Twist the lemon peel over the glass and add it.",
    ],
  },
  {
    id: "springcucumbergin",
    name: "Garden Gin Cooler",
    na: false,
    seasonal: "spring",
    glass: "Rocks glass",
    ing: [
      { n: "Gin", a: 40, u: "ml" },
      { n: "Cucumber juice", a: 80, u: "ml" },
      { n: "Lime juice", a: 15, u: "ml" },
      { n: "Simple syrup", a: 10, u: "ml" },
    ],
    steps: [
      "Shake the gin, cucumber juice, lime juice and syrup with ice.",
      "Strain over fresh ice in a rocks glass.",
      "Serve cold.",
    ],
  },
  {
    id: "springstrawberrybasil",
    name: "Strawberry Basil Smash",
    na: false,
    seasonal: "spring",
    glass: "Rocks glass",
    ing: [
      { n: "Vodka", a: 40, u: "ml" },
      { n: "Strawberry puree", a: 50, u: "ml" },
      { n: "Basil", a: 4, u: "leaves" },
      { n: "Lemon juice", a: 15, u: "ml" },
      { n: "Simple syrup", a: 10, u: "ml" },
    ],
    steps: [
      "Press the basil with the syrup in a shaker.",
      "Add the vodka, strawberry puree, lemon juice and ice. Shake hard.",
      "Strain over ice in a rocks glass.",
    ],
  },
  {
    id: "summerwatermelon",
    name: "Watermelon Limeade",
    na: true,
    seasonal: "summer",
    glass: "Tall glass",
    ing: [
      { n: "Watermelon juice", a: 180, u: "ml" },
      { n: "Lime juice", a: 20, u: "ml" },
      { n: "Simple syrup", a: 10, u: "ml" },
      { n: "Mint", a: 4, u: "leaves" },
    ],
    steps: [
      "Press the mint in the bottom of a tall glass.",
      "Add the watermelon juice, lime juice and syrup with ice.",
      "Stir well and serve.",
    ],
  },
  {
    id: "summerpineapple",
    name: "Pineapple Coconut Cooler",
    na: true,
    seasonal: "summer",
    glass: "Tall glass",
    ing: [
      { n: "Pineapple juice", a: 140, u: "ml" },
      { n: "Coconut water", a: 80, u: "ml" },
      { n: "Lime juice", a: 15, u: "ml" },
    ],
    steps: [
      "Fill a tall glass with ice.",
      "Pour in the pineapple juice, coconut water and lime juice.",
      "Stir once and serve.",
    ],
  },
  {
    id: "summerpeachtea",
    name: "Peach Tea Cooler",
    na: true,
    seasonal: "summer",
    glass: "Tall glass",
    ing: [
      { n: "Peach nectar", a: 60, u: "ml" },
      { n: "Iced tea", a: 140, u: "ml" },
      { n: "Lemon juice", a: 10, u: "ml" },
    ],
    steps: [
      "Pour the iced tea into a tall glass over ice.",
      "Add the peach nectar and lemon juice.",
      "Stir once and serve.",
    ],
  },
  {
    id: "summermango",
    name: "Mango Sunset",
    na: true,
    seasonal: "summer",
    glass: "Tall glass",
    ing: [
      { n: "Mango juice", a: 120, u: "ml" },
      { n: "Orange juice", a: 60, u: "ml" },
      { n: "Grenadine", a: 10, u: "ml" },
      { n: "Sparkling water", a: 40, u: "ml" },
    ],
    steps: [
      "Pour the mango and orange juice over ice.",
      "Slowly add the grenadine so it sinks.",
      "Top with sparkling water and serve without stirring.",
    ],
  },
  {
    id: "summercucumbermint",
    name: "Cucumber Mint Fizz",
    na: true,
    seasonal: "summer",
    glass: "Wine glass",
    ing: [
      { n: "Cucumber juice", a: 120, u: "ml" },
      { n: "Lime juice", a: 15, u: "ml" },
      { n: "Mint", a: 5, u: "leaves" },
      { n: "Soda water", a: 60, u: "ml" },
    ],
    steps: [
      "Press the mint with the lime juice.",
      "Add the cucumber juice and ice, then top with soda water.",
      "Stir once and serve.",
    ],
  },
  {
    id: "summerblueberry",
    name: "Blueberry Basil Lemonade",
    na: true,
    seasonal: "summer",
    glass: "Tall glass",
    ing: [
      { n: "Blueberry juice", a: 100, u: "ml" },
      { n: "Lemonade", a: 100, u: "ml" },
      { n: "Basil", a: 2, u: "leaves" },
    ],
    steps: [
      "Press the basil in the bottom of a tall glass.",
      "Add the blueberry juice and lemonade with ice.",
      "Stir well and serve.",
    ],
  },
  {
    id: "summercitrus",
    name: "Citrus Beach Punch",
    na: true,
    seasonal: "summer",
    glass: "Tall glass",
    ing: [
      { n: "Orange juice", a: 90, u: "ml" },
      { n: "Pineapple juice", a: 60, u: "ml" },
      { n: "Lemon juice", a: 15, u: "ml" },
      { n: "Grenadine", a: 10, u: "ml" },
    ],
    steps: [
      "Stir the orange, pineapple and lemon juice with ice.",
      "Add the grenadine and let it settle.",
      "Serve in a tall glass.",
    ],
  },
  {
    id: "summerberry",
    name: "Berry Breeze",
    na: true,
    seasonal: "summer",
    glass: "Wine glass",
    ing: [
      { n: "Cranberry juice", a: 100, u: "ml" },
      { n: "Grapefruit juice", a: 60, u: "ml" },
      { n: "Soda water", a: 60, u: "ml" },
      { n: "Mint", a: 3, u: "leaves" },
    ],
    steps: [
      "Pour the cranberry and grapefruit juice over ice.",
      "Top with soda water.",
      "Add the mint and stir once.",
    ],
  },
  {
    id: "summerseaside",
    name: "Seaside Spritz",
    na: false,
    seasonal: "summer",
    glass: "Wine glass",
    ing: [
      { n: "Prosecco", a: 100, u: "ml" },
      { n: "Aperitif bitters", a: 20, u: "ml" },
      { n: "Soda water", a: 40, u: "ml" },
      { n: "Orange slice", a: 1, u: "slice" },
    ],
    steps: [
      "Fill a wine glass with ice.",
      "Pour in the prosecco and aperitif bitters.",
      "Top with soda water and add the orange slice.",
    ],
  },
  {
    id: "summerrumpunch",
    name: "Rum Punch",
    na: false,
    seasonal: "summer",
    glass: "Tall glass",
    ing: [
      { n: "White rum", a: 40, u: "ml" },
      { n: "Pineapple juice", a: 80, u: "ml" },
      { n: "Orange juice", a: 40, u: "ml" },
      { n: "Lime juice", a: 15, u: "ml" },
      { n: "Grenadine", a: 10, u: "ml" },
    ],
    steps: [
      "Shake the rum, pineapple, orange and lime juice with ice.",
      "Pour into a tall glass and add the grenadine.",
      "Stir once and serve.",
    ],
  },
  {
    id: "autumnapple",
    name: "Apple Cinnamon Cooler",
    na: true,
    seasonal: "autumn",
    glass: "Tall glass",
    ing: [
      { n: "Apple juice", a: 150, u: "ml" },
      { n: "Cinnamon syrup", a: 15, u: "ml" },
      { n: "Lemon juice", a: 10, u: "ml" },
      { n: "Soda water", a: 50, u: "ml" },
    ],
    steps: [
      "Stir the apple juice, cinnamon syrup and lemon juice.",
      "Pour over ice in a tall glass.",
      "Top with soda water and stir once.",
    ],
  },
  {
    id: "autumnpumpkin",
    name: "Pumpkin Spice Latte",
    na: true,
    seasonal: "autumn",
    glass: "Mug",
    ing: [
      { n: "Whole milk", a: 180, u: "ml" },
      { n: "Espresso", a: 60, u: "ml" },
      { n: "Pumpkin puree", a: 30, u: "g" },
      { n: "Cinnamon", a: 1, u: "pinch" },
      { n: "Nutmeg", a: 1, u: "pinch" },
    ],
    steps: [
      "Warm the milk with the pumpkin puree and spices.",
      "Whisk until smooth, then add the espresso.",
      "Pour into a mug and serve warm.",
    ],
  },
  {
    id: "autumnmaple",
    name: "Maple Pecan Milk",
    na: true,
    seasonal: "autumn",
    glass: "Mug",
    ing: [
      { n: "Whole milk", a: 150, u: "ml" },
      { n: "Maple syrup", a: 15, u: "ml" },
      { n: "Pecan syrup", a: 10, u: "ml" },
      { n: "Cinnamon", a: 1, u: "pinch" },
    ],
    steps: [
      "Warm the milk with the maple and pecan syrup.",
      "Whisk until it steams, without boiling.",
      "Pour into a mug and add the cinnamon.",
    ],
  },
  {
    id: "autumnpear",
    name: "Pear Vanilla Soda",
    na: true,
    seasonal: "autumn",
    glass: "Tall glass",
    ing: [
      { n: "Pear juice", a: 140, u: "ml" },
      { n: "Vanilla syrup", a: 15, u: "ml" },
      { n: "Soda water", a: 60, u: "ml" },
    ],
    steps: [
      "Stir the vanilla syrup into the pear juice.",
      "Pour over ice in a tall glass.",
      "Top with soda water and stir once.",
    ],
  },
  {
    id: "autumnfig",
    name: "Fig Honey Fizz",
    na: true,
    seasonal: "autumn",
    glass: "Wine glass",
    ing: [
      { n: "Fig juice", a: 100, u: "ml" },
      { n: "Honey", a: 10, u: "ml" },
      { n: "Lemon juice", a: 15, u: "ml" },
      { n: "Sparkling water", a: 80, u: "ml" },
    ],
    steps: [
      "Stir the honey into the fig and lemon juice.",
      "Pour over ice in a wine glass.",
      "Top with sparkling water and stir once.",
    ],
  },
  {
    id: "autumncranberryapple",
    name: "Cranberry Apple Punch",
    na: true,
    seasonal: "autumn",
    glass: "Tall glass",
    ing: [
      { n: "Cranberry juice", a: 100, u: "ml" },
      { n: "Apple juice", a: 80, u: "ml" },
      { n: "Orange peel", a: 1, u: "strip" },
      { n: "Cinnamon stick", a: 1, u: "stick" },
    ],
    steps: [
      "Warm the cranberry and apple juice with the cinnamon.",
      "Take off the heat and add the orange peel.",
      "Pour into a glass and serve warm.",
    ],
  },
  {
    id: "autumnmarshmallow",
    name: "Toasted Marshmallow Cocoa",
    na: true,
    seasonal: "autumn",
    glass: "Mug",
    ing: [
      { n: "Whole milk", a: 160, u: "ml" },
      { n: "Cocoa powder", a: 8, u: "g" },
      { n: "Marshmallow syrup", a: 15, u: "ml" },
      { n: "Whipped cream", a: 30, u: "g" },
    ],
    steps: [
      "Warm the milk and whisk in the cocoa and marshmallow syrup.",
      "Pour into a mug.",
      "Top with whipped cream and serve.",
    ],
  },
  {
    id: "autumncider",
    name: "Golden Hour Cider",
    na: true,
    seasonal: "autumn",
    glass: "Mug",
    ing: [
      { n: "Apple cider", a: 150, u: "ml" },
      { n: "Ginger ale", a: 80, u: "ml" },
      { n: "Cinnamon stick", a: 1, u: "stick" },
    ],
    steps: [
      "Warm the apple cider with the cinnamon stick.",
      "Pour into a mug and top with ginger ale.",
      "Serve warm.",
    ],
  },
  {
    id: "autumnwhiskey",
    name: "Harvest Whiskey Smash",
    na: false,
    seasonal: "autumn",
    glass: "Rocks glass",
    ing: [
      { n: "Whiskey", a: 40, u: "ml" },
      { n: "Maple syrup", a: 10, u: "ml" },
      { n: "Lemon juice", a: 15, u: "ml" },
      { n: "Apple slice", a: 1, u: "slice" },
    ],
    steps: [
      "Shake the whiskey, maple syrup and lemon juice with ice.",
      "Strain over ice in a rocks glass.",
      "Add the apple slice and serve.",
    ],
  },
  {
    id: "autumnrum",
    name: "Autumn Spiced Rum",
    na: false,
    seasonal: "autumn",
    glass: "Mug",
    ing: [
      { n: "Spiced rum", a: 40, u: "ml" },
      { n: "Apple cider", a: 100, u: "ml" },
      { n: "Ginger beer", a: 50, u: "ml" },
      { n: "Lime juice", a: 10, u: "ml" },
    ],
    steps: [
      "Warm the cider and pour it into a mug.",
      "Add the spiced rum and lime juice.",
      "Top with ginger beer and stir once.",
    ],
  },
  // The ten most ordered cocktails in the world. Each one reads Boozy, so it
  // sits in the Boozy category and behind Pour Plus.
  {
    id: "classicmargarita",
    name: "Margarita",
    na: false,
    glass: "Coupe glass",
    ing: [
      { n: "Tequila", a: 50, u: "ml" },
      { n: "Triple sec", a: 25, u: "ml" },
      { n: "Lime juice", a: 25, u: "ml" },
      { n: "Simple syrup", a: 10, u: "ml" },
      { n: "Salt", a: 1, u: "pinch" },
    ],
    steps: [
      "Shake the tequila, triple sec, lime juice and syrup with ice.",
      "Strain into a coupe glass.",
      "Run a lime wedge on the rim and add the salt.",
    ],
  },
  {
    id: "classicmojito",
    name: "Mojito",
    na: false,
    glass: "Highball glass",
    ing: [
      { n: "White rum", a: 50, u: "ml" },
      { n: "Lime juice", a: 25, u: "ml" },
      { n: "Simple syrup", a: 15, u: "ml" },
      { n: "Mint leaves", a: 8, u: "leaves" },
      { n: "Soda water", a: 80, u: "ml" },
      { n: "Ice", a: 2, u: "cups" },
    ],
    steps: [
      "Press the mint leaves gently into the syrup and lime juice.",
      "Add the rum and fill the glass with ice.",
      "Top with soda water and stir once.",
    ],
  },
  {
    id: "classicoldfashioned",
    name: "Old Fashioned",
    na: false,
    glass: "Rocks glass",
    ing: [
      { n: "Bourbon", a: 60, u: "ml" },
      { n: "Simple syrup", a: 10, u: "ml" },
      { n: "Aromatic bitters", a: 2, u: "dashes" },
      { n: "Orange peel", a: 1, u: "strip" },
      { n: "Ice", a: 1, u: "cups" },
    ],
    steps: [
      "Stir the bourbon, syrup and bitters with ice.",
      "Strain over a large ice cube in a rocks glass.",
      "Twist the orange peel over the drink and add it.",
    ],
  },
  {
    id: "classicnegroni",
    name: "Negroni",
    na: false,
    glass: "Rocks glass",
    ing: [
      { n: "Gin", a: 30, u: "ml" },
      { n: "Campari", a: 30, u: "ml" },
      { n: "Sweet vermouth", a: 30, u: "ml" },
      { n: "Orange peel", a: 1, u: "strip" },
      { n: "Ice", a: 1, u: "cups" },
    ],
    steps: [
      "Stir the gin, Campari and sweet vermouth with ice.",
      "Strain over ice in a rocks glass.",
      "Add the orange peel.",
    ],
  },
  {
    id: "classicdrymartini",
    name: "Dry Martini",
    na: false,
    glass: "Martini glass",
    ing: [
      { n: "Gin", a: 60, u: "ml" },
      { n: "Dry vermouth", a: 10, u: "ml" },
      { n: "Olives", a: 1, u: "whole" },
      { n: "Ice", a: 1, u: "cups" },
    ],
    steps: [
      "Stir the gin and dry vermouth with ice until cold.",
      "Strain into a chilled martini glass.",
      "Add the olive.",
    ],
  },
  {
    id: "classicmanhattan",
    name: "Manhattan",
    na: false,
    glass: "Coupe glass",
    ing: [
      { n: "Bourbon", a: 50, u: "ml" },
      { n: "Sweet vermouth", a: 20, u: "ml" },
      { n: "Aromatic bitters", a: 2, u: "dashes" },
      { n: "Orange peel", a: 1, u: "strip" },
    ],
    steps: [
      "Stir the bourbon, sweet vermouth and bitters with ice.",
      "Strain into a coupe glass.",
      "Add the orange peel.",
    ],
  },
  {
    id: "classicdaiquiri",
    name: "Daiquiri",
    na: false,
    glass: "Coupe glass",
    ing: [
      { n: "White rum", a: 60, u: "ml" },
      { n: "Lime juice", a: 20, u: "ml" },
      { n: "Simple syrup", a: 15, u: "ml" },
    ],
    steps: [
      "Shake the rum, lime juice and syrup with ice.",
      "Strain into a chilled coupe glass.",
      "Serve at once.",
    ],
  },
  {
    id: "classicwhiskeysour",
    name: "Whiskey Sour",
    na: false,
    glass: "Rocks glass",
    ing: [
      { n: "Bourbon", a: 50, u: "ml" },
      { n: "Lemon juice", a: 25, u: "ml" },
      { n: "Simple syrup", a: 15, u: "ml" },
      { n: "Egg white", a: 1, u: "whole" },
      { n: "Aromatic bitters", a: 2, u: "dashes" },
      { n: "Ice", a: 1, u: "cups" },
    ],
    steps: [
      "Shake the bourbon, lemon juice, syrup and egg white without ice.",
      "Add ice and shake again until cold.",
      "Strain over ice and add the bitters on top.",
    ],
  },
  {
    id: "classiccosmopolitan",
    name: "Cosmopolitan",
    na: false,
    glass: "Martini glass",
    ing: [
      { n: "Vodka", a: 40, u: "ml" },
      { n: "Triple sec", a: 20, u: "ml" },
      { n: "Cranberry juice", a: 40, u: "ml" },
      { n: "Lime juice", a: 15, u: "ml" },
    ],
    steps: [
      "Shake the vodka, triple sec, cranberry and lime juice with ice.",
      "Strain into a chilled martini glass.",
      "Serve at once.",
    ],
  },
  {
    id: "classicmoscowmule",
    name: "Moscow Mule",
    na: false,
    glass: "Mug",
    ing: [
      { n: "Vodka", a: 50, u: "ml" },
      { n: "Ginger beer", a: 120, u: "ml" },
      { n: "Lime juice", a: 15, u: "ml" },
      { n: "Ice", a: 1, u: "cups" },
    ],
    steps: [
      "Fill a mug with ice and add the vodka and lime juice.",
      "Top with ginger beer.",
      "Stir once and serve.",
    ],
  },
];

export const DIRTY_SODA_IDS = new Set([
  "dirtyclassiccola",
  "dirtycherrypeppersoda",
  "dirtylemonlimesoda",
  "dirtyrootbeer",
  "dirtyorangesoda",
  "dirtycitrusfizz",
  "dirtygingerale",
  "dirtycherrycola",
  "dirtycreamsoda",
  "dirtygrapesoda",
]);

/** The ten juices the free app comes with. Like the sodas, they cannot be removed. */
export const JUICE_IDS = new Set([
  "juiceorange",
  "juicegarden",
  "juicewatermelon",
  "juicepineapple",
  "juicebeet",
  "juicegrapefruit",
  "juicemango",
  "juiceberry",
  "juicepeachpear",
  "juicecarrotginger",
]);

/** The ten sweet drinks the free app comes with. They cannot be removed either. */
export const SWEET_IDS = new Set([
  "creamchocolate",
  "creamcaramel",
  "creamstrawberry",
  "creambanana",
  "creampeach",
  "creamraspberry",
  "creammaple",
  "creamhazelnut",
  "creamcoconut",
  "creamhoney",
]);

/** The ten healthy drinks the free app comes with. They cannot be removed either. */
export const HEALTHY_IDS = new Set([
  "kidsgrow",
  "kidsiron",
  "kidscalcium",
  "womencycle",
  "womeniron",
  "womenbalance",
  "menzinc",
  "menbeet",
  "dailygreen",
  "sunriseorange",
]);

/** The ten iconic cocktails: they come with Pour Plus and cannot be removed. */
export const ICONIC_COCKTAIL_IDS = new Set([
  "classicmargarita",
  "classicmojito",
  "classicoldfashioned",
  "classicnegroni",
  "classicdrymartini",
  "classicmanhattan",
  "classicdaiquiri",
  "classicwhiskeysour",
  "classiccosmopolitan",
  "classicmoscowmule",
]);

/** Every drink the free app comes with: sodas, juices, sweet and healthy drinks. */
export const FREE_DRINK_IDS = new Set([
  ...DIRTY_SODA_IDS,
  ...JUICE_IDS,
  ...SWEET_IDS,
  ...HEALTHY_IDS,
]);

/** [left %, top %, width %, rotation deg, svg markup] */
export type GarnishPiece = [number, number, number, number, string];

const ICE =
  '<rect x="12" y="12" width="76" height="76" rx="14" fill="#fff" fill-opacity=".5" stroke="#8FB6C9" stroke-width="4"/><path d="M28 30l16-6" stroke="#fff" stroke-width="5" stroke-linecap="round"/>';
const BEAN =
  '<ellipse cx="50" cy="50" rx="40" ry="28" fill="#4A2C1A"/><path d="M14 50Q50 40 86 50" stroke="#1E0F08" stroke-width="5" fill="none"/>';
const MINT =
  '<path d="M50 100V45" stroke="#1F7A44" stroke-width="4"/><g fill="#2E9E5B"><ellipse cx="50" cy="28" rx="14" ry="22"/><ellipse cx="28" cy="48" rx="12" ry="20" transform="rotate(-40 28 48)"/><ellipse cx="72" cy="48" rx="12" ry="20" transform="rotate(40 72 48)"/></g>';
const PEEL =
  '<path d="M10 80C30 10 70 10 90 60" fill="none" stroke="#F28C1B" stroke-width="12" stroke-linecap="round"/>';
const LEMON =
  '<circle cx="50" cy="50" r="44" fill="#F6E36B" stroke="#E8C93A" stroke-width="6"/><path d="M50 10V90M10 50H90M22 22L78 78M78 22L22 78" stroke="#FFF6B8" stroke-width="3"/><circle cx="50" cy="50" r="6" fill="#FFF6B8"/>';
const CHERRY =
  '<path d="M50 38C52 20 62 10 76 6" stroke="#2E7D32" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="48" cy="64" r="28" fill="#C8102E"/><circle cx="40" cy="54" r="6" fill="#fff" fill-opacity=".55"/>';
const LIME =
  '<circle cx="50" cy="50" r="44" fill="#9BCB3C" stroke="#5E9B1E" stroke-width="6"/><path d="M50 10V90M10 50H90M22 22L78 78M78 22L22 78" stroke="#E6F3B0" stroke-width="3"/><circle cx="50" cy="50" r="6" fill="#E6F3B0"/>';
const CINNAMON =
  '<g fill="#8B5A2B"><circle cx="24" cy="32" r="5"/><circle cx="43" cy="20" r="4"/><circle cx="65" cy="31" r="5"/><circle cx="78" cy="48" r="4"/><circle cx="53" cy="55" r="4"/><circle cx="31" cy="67" r="5"/><circle cx="69" cy="77" r="4"/></g>';
const SALT =
  '<g fill="#F5F4E9"><circle cx="20" cy="42" r="4"/><circle cx="39" cy="28" r="3"/><circle cx="58" cy="39" r="4"/><circle cx="78" cy="30" r="3"/><circle cx="31" cy="61" r="3"/><circle cx="51" cy="72" r="4"/><circle cx="73" cy="60" r="3"/></g>';
export const GARNISHES: Record<string, GarnishPiece[]> = {
  "Lime wheel": [[58, -14, 38, -20, LIME]],
  "Lime wedge": [[58, -14, 38, -20, LIME]],
  Salt: [[25, -12, 48, 0, SALT]],
  Cinnamon: [[28, -10, 44, 0, CINNAMON]],
  Ice: [
    [14, 10, 28, -12, ICE],
    [46, 4, 28, 10, ICE],
    [28, 30, 28, -4, ICE],
  ],
  Mint: [[40, -22, 42, 8, MINT]],
  "Orange peel": [[55, -16, 40, 10, PEEL]],
  "Coffee beans": [
    [30, 1, 16, -20, BEAN],
    [48, -1, 16, 15, BEAN],
    [40, 5, 16, 70, BEAN],
  ],
  "Lemon wheel": [[58, -14, 38, -20, LEMON]],
  "Maraschino cherry": [[52, -16, 26, 0, CHERRY]],
};

/** Sidebar icon paths (24x24 viewBox), by recipe id. */
export const RECIPE_ICONS: Record<string, string> = {
  kiwispinachstarter: '<path d="M7 7h10l-1.5 13h-7z"/><circle cx="12" cy="15" r="3"/><path d="M12 12v6M9 15h6"/>',
  rooibosvanillarooftop: '<path d="M5 8h11v8a4 4 0 1-4H9a4 4 0 1-4-4z"/><path d="M16 10h2a2.5 2.5 0 1 0 5h-2"/><path d="M9 3c-1 2 0 3M13 3c-1 2 0 3"/>',
  tomatobasilcooler: '<path d="M6 9h12l-1.5 11h-9z"/><path d="M12 9c0-2 1.5-3.5 4-3.5 0 2-1.5 3.5-4 3.5z"/>',
  applecucumberpress: '<path d="M7 8h10l-1.5 12h-7z"/><path d="M13 3.5c1.5 1.5 3 0 4-1.5-1-1.5-3 0-4z"/>',
  almonthoneysip: '<path d="M5 8h11v8a4 4 0 1-4H9a4 4 0 1-4-4z"/><path d="M16 10h2a2.5 2.5 0 1 0 5h-2"/><path d="M8 6h8"/>',
  greenteapeachcalm: '<path d="M4 8h10l-2 12h-6z"/><path d="M14 10h3a2.5 2.5 0 1 0 5h-3"/><circle cx="18" cy="6" r="2"/>',
  watermelonrosepress: '<path d="M4 8a8 8 0 16 0z"/><path d="M8 11a5 5 0 8 0"/>',
  tamarindgingerfizz: '<path d="M7 8h10l-1.5 12h-7z"/><path d="M12 3v5M9.5 4.5l2.5 3 2.5-3"/>',
  grapeseabuck: '<path d="M7 7h10l-1.5 13h-7z"/><circle cx="12" cy="13" r="1.3"/><circle cx="14.5" cy="16" r="1.3"/><circle cx="9.5" cy="16" r="1.3"/>',
  coconutlimehydrator: '<path d="M5 9a7 7 0 14 0z"/><path d="M12 9V5l4-2"/><path d="M9 12h6"/>',
  hibiscusfizz:
    '<path d="M7 8h10l-1.5 12h-7z"/><circle cx="16.5" cy="5.5" r="2.5"/><path d="M16.5 3v5M14 5.5h5"/>',
  coldbrewtonic: '<path d="M7 8h10l-1.5 12h-7z"/><path d="M8.2 13h7.6M8.6 16h6.8"/>',
  cucumberbasil: '<path d="M7 8h10l-1.5 12h-7z"/><path d="M13 8c0-3 2-5-5 0 3-2 5-5z"/>',
  spicedcider:
    '<path d="M5 8h11v8a4 4 0 1-4H9a4 4 0 1-4-4z"/><path d="M16 10h2a2.5 2.5 0 1 0 5h-2"/><path d="M10 2l4 6"/>',
  beetiron: '<path d="M7 8h10l-1.5 12h-7z"/><path d="M12 11c2 2.5 2 4 0 5.5-2-1.5-2-3 0-5.5z"/>',
  raspleaf: '<path d="M7 8h10l-1.5 12h-7z"/><rect x="9.5" y="11" width="4" height="4" rx="1"/>',
  cherrysip: '<path d="M7 8h10l-1.5 12h-7z"/><circle cx="16.5" cy="6" r="2"/><path d="M11 8l5-2"/>',
  sesamelatte:
    '<path d="M5 8h11v8a4 4 0 1-4H9a4 4 0 1-4-4z"/><path d="M16 10h2a2.5 2.5 0 1 0 5h-2"/><path d="M9 3c-1 2 0 3M13 3c-1 2 0 3"/>',
  greenjuice: '<path d="M7 7h10l-1.5 13h-7z"/><path d="M9.5 15c0-3 2-5-5 0 3-2 5-5z"/>',
  gingershot: '<path d="M8 8h8l-11H9z"/><path d="M8.6 12h6.8"/>',
  berrysmoothie:
    '<path d="M7 8h10l-1.5 12h-7z"/><path d="M13 3l-1 8"/><circle cx="12" cy="15" r="1.2"/>',
  goldenmilk:
    '<path d="M5 8h11v8a4 4 0 1-4H9a4 4 0 1-4-4z"/><path d="M16 10h2a2.5 2.5 0 1 0 5h-2"/><path d="M9 3c-1 2 0 3M13 3c-1 2 0 3"/>',
  limeade: '<path d="M7 8h10l-1.5 12h-7z"/><path d="M14 6a3.5 3.5 0 1 6 0z"/>',
  mintlimeade: '<path d="M7 8h10l-1.5 12h-7z"/><path d="M12 8c0-3 2-5-5 0 3-2 5-5z"/>',
  berrylimeade: '<path d="M7 8h10l-1.5 12h-7z"/><path d="M13.5 3.5h6l-3 6z"/>',
  margarita: '<path d="M4 6c0 5 3 7 8 7s8-2 8-7z"/><path d="M12 13v6M8 19h8"/>',
  mojito: '<path d="M7 7h10l-1.5 13h-7z"/><path d="M13.5 2.5L12 11"/><path d="M8.2 13h7.6"/>',
  oldfashioned:
    '<path d="M5.5 7h13l-1.2 12.5H6.7z"/><rect x="9.5" y="11" width="5" height="5" rx="1"/>',
  espresso:
    '<path d="M4 5h16l-8 9z"/><path d="M12 14v5.5M8 19.5h8"/><ellipse cx="12" cy="7.8" rx="1.8" ry="1.1"/>',
  lemonade:
    '<path d="M7 8h10l-1.5 12h-7z"/><circle cx="17" cy="6" r="3"/><path d="M17 3v6M14 6h6"/>',
  shirley:
    '<path d="M7 8h10l-1.5 12h-7z"/><path d="M11.5 8L13 2.5"/><circle cx="16.5" cy="6" r="2" fill="currentColor"/>',
};

export const CARBONATED = new Set([
  "Soda water",
  "Sparkling water",
  "Ginger ale",
  "Tonic water",
  "Cola",
  "Spiced cherry soda",
  "Lemon-lime soda",
  "Root beer",
  "Orange soda",
  "Citrus soda",
  "Cherry cola",
  "Cream soda",
  "Grape soda",
]);
