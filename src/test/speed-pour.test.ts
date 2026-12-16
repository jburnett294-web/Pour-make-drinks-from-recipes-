import { describe, expect, it } from "vitest";

import {
  BAR_BY_ID,
  BAR_ITEMS,
  BOT_PACE_DRINKS,
  BOT_PACE_MAX,
  BOT_PACE_MIN,
  BOT_PACE_START,
  CUSTOMERS,
  DRINKS,
  GAME_GLASSES,
  GLASS_KEYS,
  RIVAL_NAMES,
  RUN_ORDERS,
  SHIFT_ORDERS,
  barItemsIn,
  botDifficulty,
  botDifficultyForPace,
  botGlassAt,
  botPaceFromDrinks,
  defaultWin,
  drinkSpirit,
  drinkSpread,
  botIsPouring,
  botJustDumped,
  formatSeconds,
  isComplete,
  makeOrderRun,
  makeShift,
  needsPour,
  orderPours,
  orderWeight,
  pickRivalName,
  planBot,
  planBotForPace,
  pouredCount,
  randomOrderDrink,
  recipeChips,
  totalPours,
  type ItemId,
} from "@/lib/speed-pour";

/** A small repeatable random source for rule tests. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe("the bar", () => {
  it("has the core bar: 14 bottles, 14 mixers and 8 garnishes", () => {
    expect(BAR_ITEMS).toHaveLength(36);
    expect(barItemsIn("spirit").map((item) => item.name)).toEqual([
      "Vodka",
      "Gin",
      "Whiskey",
      "Rum",
      "Bourbon",
      "Tequila",
      "Brandy",
      "Triple sec",
      "Campari",
      "Sweet vermouth",
      "Dry vermouth",
      "Aperol",
      "Prosecco",
      "Coffee liqueur",
    ]);
    expect(barItemsIn("mixer").map((item) => item.name)).toEqual([
      "Cola",
      "Tonic",
      "Orange juice",
      "Lime juice",
      "Soda water",
      "Ginger beer",
      "Cranberry juice",
      "Lemon juice",
      "Simple syrup",
      "Aromatic bitters",
      "Grenadine",
      "Pineapple juice",
      "Coconut cream",
      "Espresso",
    ]);
    expect(barItemsIn("garnish").map((item) => item.name)).toEqual([
      "Lime wedge",
      "Mint",
      "Cherry",
      "Orange peel",
      "Lemon wedge",
      "Olive",
      "Salt rim",
      "Sugar rim",
    ]);
    expect(new Set(BAR_ITEMS.map((item) => item.id)).size).toBe(36);
    for (const item of BAR_ITEMS) {
      expect(BAR_BY_ID[item.id]).toBe(item);
      expect(item.color).toMatch(/^#[0-9A-F]{6}$/i);
      expect(item.name.length).toBeGreaterThan(1);
    }
  });

  it("lists five glasses from the shot to the jug, filling with more pours as they grow", () => {
    expect(GLASS_KEYS).toEqual(["shot", "rocks", "highball", "tall", "jug"]);
    const pours = GLASS_KEYS.map((key) => GAME_GLASSES[key].pours);
    expect(pours).toEqual([...pours].sort((a, b) => a - b));
    expect(GAME_GLASSES.shot.pours).toBe(2);
    expect(GAME_GLASSES.jug.pours).toBe(7);
    expect(GAME_GLASSES.jug.name).toBe("Jug");
  });
});

describe("the order book", () => {
  it("uses only real bar items, fills the stated glass and needs at least two things", () => {
    expect(new Set(DRINKS.map((drink) => drink.id)).size).toBe(DRINKS.length);
    expect(new Set(DRINKS.map((drink) => drink.name)).size).toBe(DRINKS.length);
    for (const drink of DRINKS) {
      const glass = GAME_GLASSES[drink.glass];
      expect(glass).toBeDefined();
      expect(totalPours(drink)).toBe(glass.pours);
      expect(drink.parts.length).toBeGreaterThanOrEqual(2);
      for (const part of drink.parts) {
        expect(BAR_BY_ID[part.item]).toBeDefined();
        expect(Number.isInteger(part.count)).toBe(true);
        expect(part.count).toBeGreaterThan(0);
      }
      const seen = new Set(drink.parts.map((part) => part.item));
      expect(seen.size).toBe(drink.parts.length);
    }
  });

  it("has simple and complicated drinks, from two things to five", () => {
    const counts = new Set(DRINKS.map((drink) => drink.parts.length));
    expect([...counts].sort((a, b) => a - b)).toEqual([2, 3, 4, 5]);
    expect(DRINKS.some((drink) => drink.parts.length === 2)).toBe(true);
    expect(DRINKS.some((drink) => drink.parts.length === 3)).toBe(true);
    expect(DRINKS.some((drink) => drink.parts.length >= 5)).toBe(true);
    // No drink asks for the whole bar, and every drink stays to five parts.
    expect(Math.max(...DRINKS.map((drink) => drink.parts.length))).toBeLessThan(BAR_ITEMS.length);
  });

  it("offers at least two drinks in every glass size, including the jug", () => {
    for (const key of GLASS_KEYS) {
      expect(DRINKS.filter((drink) => drink.glass === key).length).toBeGreaterThanOrEqual(2);
    }
  });

  it("puts every one of the 36 bar items in at least one order", () => {
    const used = new Set<ItemId>();
    for (const drink of DRINKS) for (const part of drink.parts) used.add(part.item);
    expect(used.size).toBe(BAR_ITEMS.length);
  });

  it("serves the classic cocktails from the core bar", () => {
    const negroni = DRINKS.find((drink) => drink.id === "negroni")!;
    expect(negroni.parts.map((part) => part.item)).toEqual(["gin", "campari", "sweet_vermouth"]);
    const martini = DRINKS.find((drink) => drink.id === "dry-martini")!;
    expect(martini.parts.map((part) => part.item)).toEqual(["gin", "dry_vermouth", "olive"]);
    const espresso = DRINKS.find((drink) => drink.id === "espresso-martini")!;
    expect(espresso.parts.map((part) => part.item)).toEqual([
      "vodka",
      "coffee_liqueur",
      "espresso",
      "simple_syrup",
    ]);
    for (const id of [
      "margarita",
      "mojito",
      "old-fashioned",
      "manhattan",
      "daiquiri",
      "whiskey-sour",
      "cosmopolitan",
      "moscow-mule",
      "sidecar",
      "aperol-spritz",
      "tequila-sunrise",
      "pina-colada",
      "tom-collins",
      "lemon-drop",
    ]) {
      expect(DRINKS.some((drink) => drink.id === id)).toBe(true);
    }
  });

  it("adds bar-scatter drinks that reach the far ends of the shelves", () => {
    const scatterIds = [
      "coffee-kick",
      "campari-soda",
      "coffee-colada",
      "espresso-tonic",
      "pineapple-spritz",
      "pineapple-margarita",
      "coconut-hurricane",
      "prosecco-punch",
    ];
    for (const id of scatterIds) {
      const drink = DRINKS.find((entry) => entry.id === id);
      expect(drink).toBeDefined();
      expect(drinkSpread(drink!)).toBeGreaterThanOrEqual(15);
    }
    // Basic drinks stay in the book with a short reach.
    const basic = DRINKS.find((drink) => drink.id === "vodka-tonic")!;
    const scatter = DRINKS.find((drink) => drink.id === "prosecco-punch")!;
    expect(drinkSpread(basic)).toBeLessThanOrEqual(3);
    expect(orderWeight(scatter)).toBeGreaterThan(orderWeight(basic) * 3);
  });

  it("spreads orderPours out in ticket order and counts to the glass", () => {
    for (const drink of DRINKS) {
      const pours = orderPours(drink);
      expect(pours).toHaveLength(GAME_GLASSES[drink.glass].pours);
      expect(isComplete(drink, pours)).toBe(true);
      let at = 0;
      for (const part of drink.parts) {
        for (let count = 0; count < part.count; count += 1) {
          expect(pours[at]).toBe(part.item);
          at += 1;
        }
      }
    }
  });
});

describe("a glass of drink", () => {
  const tonic = DRINKS.find((drink) => drink.id === "gin-tonic")!;

  it("counts pours and asks only for what is still missing", () => {
    expect(pouredCount(["gin", "gin", "cola"], "gin")).toBe(2);
    expect(pouredCount(["gin"], "cola")).toBe(0);
    expect(needsPour(tonic, [], "gin")).toBe(true);
    expect(needsPour(tonic, ["gin", "gin"], "gin")).toBe(false);
    expect(needsPour(tonic, [], "cola")).toBe(false);
    expect(isComplete(tonic, ["gin"])).toBe(false);
    expect(isComplete(tonic, ["gin", "gin", "tonic", "lime_wedge"])).toBe(true);
    // Order of taps does not matter, only what ends up in the glass.
    expect(isComplete(tonic, ["lime_wedge", "tonic", "gin", "gin"])).toBe(true);
  });

  it("rejects extra and wrong pours", () => {
    expect(isComplete(tonic, ["gin", "gin", "tonic", "cherry"])).toBe(false);
    expect(isComplete(tonic, ["gin", "gin", "gin", "tonic", "lime_wedge"])).toBe(false);
    expect(isComplete(tonic, ["gin", "gin", "gin", "tonic"])).toBe(false);
  });

  it("shows a ticket chip for each part with what is left", () => {
    const chips = recipeChips(tonic, ["gin"]);
    expect(chips.map((chip) => [chip.item.name, chip.done, chip.total, chip.left])).toEqual([
      ["Gin", 1, 2, 1],
      ["Tonic", 0, 1, 1],
      ["Lime wedge", 0, 1, 1],
    ]);
    const done = recipeChips(tonic, ["gin", "gin", "tonic", "lime_wedge"]);
    expect(done.every((chip) => chip.left === 0)).toBe(true);
  });
});

describe("a shift", () => {
  it("is five random orders: one of each glass, in a random order, with different customers", () => {
    const seeds = [1, 2, 3, 7, 11, 42, 99, 1234, 55555, 987654321];
    const sequences = new Set<string>();
    for (const seed of seeds) {
      const shift = makeShift(seeded(seed));
      expect(shift).toHaveLength(SHIFT_ORDERS);
      expect(new Set(shift.map((order) => order.glass))).toEqual(new Set(GLASS_KEYS));
      expect(new Set(shift.map((order) => order.customer.name)).size).toBe(SHIFT_ORDERS);
      for (const order of shift) {
        expect(DRINKS).toContainEqual({ id: order.id, name: order.name, glass: order.glass, parts: order.parts });
        expect(CUSTOMERS).toContainEqual(order.customer);
      }
      sequences.add(shift.map((order) => order.id).join(","));
    }
    // Random enough: ten seeds do not give the same order twice.
    expect(sequences.size).toBeGreaterThan(1);
    const first = makeShift(seeded(5)).map((order) => order.id);
    const glassOrder = new Set<number>();
    for (let seed = 0; seed < 25; seed += 1) {
      const shift = makeShift(seeded(seed + 100));
      glassOrder.add(GLASS_KEYS.indexOf(shift[0]!.glass));
    }
    expect(glassOrder.size).toBeGreaterThan(1);
    expect(first).toHaveLength(SHIFT_ORDERS);
  });

  it("builds a one-minute run of varied orders without the same drink twice in a row", () => {
    const run = makeOrderRun(seeded(42));
    expect(run).toHaveLength(RUN_ORDERS);
    expect(RUN_ORDERS).toBeGreaterThanOrEqual(30);
    for (let index = 0; index < run.length; index += 1) {
      const order = run[index]!;
      expect(DRINKS).toContainEqual({ id: order.id, name: order.name, glass: order.glass, parts: order.parts });
      expect(CUSTOMERS).toContainEqual(order.customer);
      if (index > 0) {
        expect(order.name).not.toBe(run[index - 1]!.name);
        expect(order.glass).not.toBe(run[index - 1]!.glass);
        expect(drinkSpirit(order)).not.toBe(drinkSpirit(run[index - 1]!));
      }
    }
    expect(makeOrderRun(seeded(7), 3)).toHaveLength(3);
  });

  it("brings far-scattered drinks up more often while simple drinks still appear", () => {
    const random = seeded(123);
    let previous = "";
    let scattered = 0;
    let simple = 0;
    const samples = 400;
    for (let index = 0; index < samples; index += 1) {
      const drink = randomOrderDrink(previous || undefined, random);
      if (drinkSpread(drink) >= 14) scattered += 1;
      if (drinkSpread(drink) <= 5) simple += 1;
      previous = drink.name;
    }
    expect(scattered / samples).toBeGreaterThan(0.55);
    expect(scattered / samples).toBeLessThan(0.95);
    expect(simple).toBeGreaterThan(5);
  });

  it("changes the glass and base spirit for the next order when it can", () => {
    const random = seeded(321);
    let previous = randomOrderDrink(undefined, random);
    for (let step = 0; step < 12; step += 1) {
      const next = randomOrderDrink(previous.name, random);
      expect(next.name).not.toBe(previous.name);
      expect(next.glass).not.toBe(previous.glass);
      expect(drinkSpirit(next)).not.toBe(drinkSpirit(previous));
      previous = next;
    }
  });
});

describe("the rival", () => {
  const jug = DRINKS.find((drink) => drink.id === "party-rum-punch")!;

  it("reads the ticket, pours the recipe in order and serves on the last pour", () => {
    const recipe = orderPours(jug);
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]) {
      const plan = planBot(jug, seeded(seed));
      expect(plan.events.length).toBeGreaterThanOrEqual(7);
      expect(plan.events[0]!.at).toBeGreaterThanOrEqual(800);
      for (let index = 1; index < plan.events.length; index += 1) {
        expect(plan.events[index]!.at).toBeGreaterThanOrEqual(plan.events[index - 1]!.at + 200);
      }
      const last = plan.events[plan.events.length - 1]!;
      expect(last.kind).toBe("pour");
      expect(plan.serveAt).toBe(last.at);

      // Simulate the glass: each stretch before a dump is a run of right pours,
      // then one wrong pour. Each dump empties the glass and the rival starts over.
      let glass: ItemId[] = [];
      let sinceDump: ItemId[] = [];
      let dumps = 0;
      for (let index = 0; index < plan.events.length; index += 1) {
        const event = plan.events[index]!;
        if (event.kind === "pour") {
          const right = recipe[glass.length];
          const isNextRight = event.item === right;
          const next = plan.events[index + 1];
          if (!isNextRight) {
            // A wrong pour is always followed at once by a dump of the same glass.
            expect(next).toBeDefined();
            expect(next!.kind).toBe("dump");
            expect(next!.item).toBe(event.item);
            expect(plan.events[index + 2]).toBeDefined();
            expect(plan.events[index + 2]!.kind).toBe("pour");
          }
          glass = [...glass, event.item];
          sinceDump = [...sinceDump, event.item];
        } else {
          dumps += 1;
          // The glass held a partial recipe plus one wrong pour, and the dump empties it.
          expect(glass.length).toBeGreaterThanOrEqual(2);
          expect(glass[glass.length - 1]).toBe(event.item);
          expect(glass.slice(0, -1)).toEqual(recipe.slice(0, glass.length - 1));
          expect(event.item).not.toBe(recipe[glass.length - 1]);
          expect(sinceDump[sinceDump.length - 1]).toBe(event.item);
          glass = [];
          sinceDump = [];
        }
      }
      expect(dumps).toBeLessThanOrEqual(1);
      // After the last dump (if any) the glass is built from the first item again.
      expect(glass).toEqual(recipe);
      expect(sinceDump).toEqual(recipe);
      expect(botGlassAt(plan, plan.serveAt)).toEqual(recipe);
      expect(isComplete(jug, botGlassAt(plan, plan.serveAt))).toBe(true);
    }
  });

  it("sometimes fumbles once, and never more than once per order", () => {
    for (const round of [1, 2, 3, 4, 5]) {
      const level = botDifficulty(round);
      let fumbles = 0;
      const orders = 180;
      for (let seed = 0; seed < orders; seed += 1) {
        const plan = planBot(jug, seeded(seed), round);
        const dumps = plan.events.filter((event) => event.kind === "dump");
        expect(dumps.length).toBeLessThanOrEqual(1);
        if (dumps.length === 1) {
          fumbles += 1;
          // The wrong pour is not the recipe's next step, and the dump comes 200 ms later.
          const wrong = plan.events[plan.events.indexOf(dumps[0]!) - 1]!;
          expect(wrong.kind).toBe("pour");
          expect(dumps[0]!.at - wrong.at).toBe(200);
          // After the dump the rival rebuilds the whole glass.
          expect(plan.events.length).toBe(plan.events.indexOf(dumps[0]!) + 1 + 7);
        }
        expect(plan.serveAt).toBeLessThan(30000);
      }
      // The fumble rate follows the round's difficulty.
      expect(fumbles).toBeGreaterThan(orders * (level.fumbleChance - 0.1));
      expect(fumbles).toBeLessThan(orders * (level.fumbleChance + 0.1));
    }
  });

  it("starts easy on order 1 and gets harder through the shift", () => {
    const levels = [1, 2, 3, 4, 5].map((round) => botDifficulty(round));
    for (let index = 1; index < levels.length; index += 1) {
      const before = levels[index - 1]!;
      const after = levels[index]!;
      // Each order is a step harder: a shorter read, faster pours, fewer fumbles.
      expect(after.readMin).toBeLessThan(before.readMin);
      expect(after.readMax).toBeLessThan(before.readMax);
      expect(after.gapMin).toBeLessThan(before.gapMin);
      expect(after.gapMax).toBeLessThan(before.gapMax);
      expect(after.fumbleChance).toBeLessThan(before.fumbleChance);
    }
    // Rounds outside the shift stay at the easy or hard end.
    expect(botDifficulty(0).gapMin).toBe(levels[0]!.gapMin);
    expect(botDifficulty(99).gapMin).toBe(levels[4]!.gapMin);

    const tall = DRINKS.find((drink) => drink.id === "rum-runner")!;
    const avgServe = (round: number) => {
      let total = 0;
      for (let seed = 0; seed < 80; seed += 1) total += planBot(tall, seeded(seed + 900), round).serveAt;
      return total / 80;
    };
    const byRound = levels.map((level) => avgServe(level.round));
    for (let index = 1; index < byRound.length; index += 1) {
      expect(byRound[index]!).toBeLessThan(byRound[index - 1]! - 300);
    }
    expect(byRound[0]!).toBeGreaterThan(byRound[4]! + 2500);

    const fumblesIn = (round: number) => {
      let count = 0;
      for (let seed = 0; seed < 400; seed += 1) {
        if (planBot(tall, seeded(seed + 2000), round).events.some((event) => event.kind === "dump")) count += 1;
      }
      return count;
    };
    const fumblesByRound = levels.map((level) => fumblesIn(level.round));
    for (let index = 1; index < fumblesByRound.length; index += 1) {
      expect(fumblesByRound[index]!).toBeLessThan(fumblesByRound[index - 1]!);
    }
  });

  it("fills the rival glass step by step and empties it on a dump", () => {
    const plan = planBot(jug, seeded(3));
    expect(botGlassAt(plan, -1)).toEqual([]);
    expect(botGlassAt(plan, 0)).toEqual([]);
    for (const event of plan.events) {
      if (event.kind === "pour") expect(botGlassAt(plan, event.at)).toContain(event.item);
      else expect(botGlassAt(plan, event.at)).toEqual([]);
    }
    expect(botGlassAt(plan, plan.serveAt)).toHaveLength(7);

    // Find a plan with a fumble and check the glass just before and at the dump.
    let withDump = plan;
    for (let seed = 0; seed < 60 && !withDump.events.some((event) => event.kind === "dump"); seed += 1) {
      withDump = planBot(jug, seeded(seed));
    }
    const dump = withDump.events.find((event) => event.kind === "dump");
    expect(dump).toBeDefined();
    const dumpAt = dump!.at;
    const before = botGlassAt(withDump, dumpAt - 1);
    expect(before[before.length - 1]).toBe(dump!.item);
    expect(botGlassAt(withDump, dumpAt)).toEqual([]);
    expect(botGlassAt(withDump, withDump.serveAt)).toHaveLength(7);

    // Pour activity is fresh only right after a pour, and dumps only right after a dump.
    const firstPour = plan.events[0]!;
    expect(botIsPouring(plan, firstPour.at + 10)).toBe(true);
    expect(botIsPouring(plan, firstPour.at + 400)).toBe(false);
    expect(botJustDumped(plan, firstPour.at + 10)).toBe(false);
    expect(botJustDumped(withDump, dumpAt + 10)).toBe(true);
    expect(botJustDumped(withDump, dumpAt + 400)).toBe(false);
  });

  it("takes longer for a jug than for a shot on average", () => {
    const shot = DRINKS.find((drink) => drink.id === "lime-drop")!;
    const shotTotal = Array.from({ length: 20 }, (_, seed) => planBot(shot, seeded(seed + 500)).serveAt);
    const jugTotal = Array.from({ length: 20 }, (_, seed) => planBot(jug, seeded(seed + 500)).serveAt);
    const avg = (list: number[]) => list.reduce((sum, value) => sum + value, 0) / list.length;
    expect(avg(jugTotal)).toBeGreaterThan(avg(shotTotal) + 2500);
  });
});

describe("the rival's pace", () => {
  it("uses the player's first three drinks, stays in range and waits for three samples", () => {
    expect(BOT_PACE_DRINKS).toBe(3);
    expect(botPaceFromDrinks([])).toBeNull();
    expect(botPaceFromDrinks([1200, 1600])).toBeNull();
    expect(botPaceFromDrinks([1200, 1600, 2000])).toBe(1600);
    // A fourth sample does not move the setting.
    expect(botPaceFromDrinks([1200, 1600, 2000, 9000])).toBe(1600);
    expect(botPaceFromDrinks([100, 200, 300])).toBe(BOT_PACE_MIN);
    expect(botPaceFromDrinks([9000, 9000, 9000])).toBe(BOT_PACE_MAX);
    expect(botPaceFromDrinks([1200, 0, 2000])).toBeNull();
  });

  it("gets faster and steadier as the player's pace gets faster", () => {
    const paces = [BOT_PACE_MIN, 1000, BOT_PACE_START, 2800, BOT_PACE_MAX];
    const levels = paces.map((pace) => botDifficultyForPace(pace));
    for (let index = 1; index < levels.length; index += 1) {
      const fast = levels[index - 1]!;
      const slow = levels[index]!;
      expect(fast.readMin).toBeLessThan(slow.readMin);
      expect(fast.readMax).toBeLessThan(slow.readMax);
      expect(fast.gapMin).toBeLessThan(slow.gapMin);
      expect(fast.gapMax).toBeLessThan(slow.gapMax);
      expect(fast.pauseMin).toBeLessThan(slow.pauseMin);
      expect(fast.pauseMax).toBeLessThan(slow.pauseMax);
      expect(fast.fumbleChance).toBeLessThan(slow.fumbleChance);
      expect(fast.hesitationChance).toBeLessThan(slow.hesitationChance);
    }
    // Values outside the range use the nearest end.
    expect(botDifficultyForPace(0)).toEqual(botDifficultyForPace(BOT_PACE_MIN));
    expect(botDifficultyForPace(99999)).toEqual(botDifficultyForPace(BOT_PACE_MAX));
    expect(botDifficultyForPace(Number.NaN)).toEqual(botDifficultyForPace(BOT_PACE_START));
  });

  it("plans the same drink faster for a fast player and slower for a slow player", () => {
    const tall = DRINKS.find((drink) => drink.id === "rum-runner")!;
    const avgServe = (pace: number) => {
      let total = 0;
      for (let seed = 0; seed < 80; seed += 1) total += planBotForPace(tall, pace, seeded(seed + 400)).serveAt;
      return total / 80;
    };
    const fast = avgServe(800);
    const medium = avgServe(1900);
    const slow = avgServe(3200);
    expect(fast).toBeLessThan(medium - 1000);
    expect(medium).toBeLessThan(slow - 2000);
    // Plans still pour the recipe cleanly and serve on the last pour.
    for (const seed of [1, 2, 3, 4, 5]) {
      const plan = planBotForPace(tall, 1500, seeded(seed));
      const last = plan.events[plan.events.length - 1]!;
      expect(last.kind).toBe("pour");
      expect(plan.serveAt).toBe(last.at);
      expect(isComplete(tall, botGlassAt(plan, plan.serveAt + 1))).toBe(true);
      expect(plan.events.filter((event) => event.kind === "dump").length).toBeLessThanOrEqual(1);
    }
  });
});

describe("the rival's name", () => {
  it("uses short names that no order customer has", () => {
    expect(RIVAL_NAMES.length).toBeGreaterThanOrEqual(5);
    expect(new Set(RIVAL_NAMES).size).toBe(RIVAL_NAMES.length);
    const customerNames = new Set(CUSTOMERS.map((customer) => customer.name));
    for (const name of RIVAL_NAMES) {
      expect(name.length).toBeGreaterThan(1);
      expect(name.length).toBeLessThanOrEqual(6);
      expect(customerNames.has(name)).toBe(false);
    }
  });

  it("picks the rival's name from the pool with the given random source", () => {
    expect(pickRivalName(() => 0)).toBe(RIVAL_NAMES[0]);
    expect(pickRivalName(() => 0.999999)).toBe(RIVAL_NAMES[RIVAL_NAMES.length - 1]);
    const random = seeded(42);
    const seen = new Set(Array.from({ length: 40 }, () => pickRivalName(random)));
    expect(seen.size).toBeGreaterThan(1);
  });
});

describe("leaving a shift", () => {
  it("gives the win to the other side by default", () => {
    const youLeft = defaultWin("you");
    expect(youLeft.winner).toBe("rival");
    expect(youLeft.title).toBe("Rival wins by default");
    expect(youLeft.note).toBe("You left the shift, so your rival takes the win by default.");

    const rivalLeft = defaultWin("rival");
    expect(rivalLeft.winner).toBe("you");
    expect(rivalLeft.title).toBe("You win by default");
    expect(rivalLeft.note).toBe("Your rival left the shift, so you take the win by default.");
  });
});

describe("the clock", () => {
  it("writes winning times in seconds with one decimal", () => {
    expect(formatSeconds(0)).toBe("0.0s");
    expect(formatSeconds(3249)).toBe("3.2s");
    expect(formatSeconds(-50)).toBe("0.0s");
  });
});
