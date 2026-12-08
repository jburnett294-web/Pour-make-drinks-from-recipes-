import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";
import { RECIPES } from "@/lib/recipes";
import { characterOf } from "@/lib/pour";

const NEW_DRINKS = [
  { id: "kiwispinachstarter", name: "Kiwi Spinach Starter", glass: "Small tumbler", note: "young children's table" },
  { id: "rooibosvanillarooftop", name: "Rooibos Vanilla Rooftop", glass: "Highball", note: "caffeine-free, evening" },
  { id: "tomatobasilcooler", name: "Tomato Basil Cooler", glass: "Highball", note: "savoury, older palates" },
  { id: "applecucumberpress", name: "Apple Cucumber Press", glass: "Rocks glass", note: "unisex everyday" },
  { id: "almonthoneysip", name: "Almond Honey Sip", glass: "Coupe", note: "soft, nourishing" },
  { id: "greenteapeachcalm", name: "Green Tea Peach Calm", glass: "Wine glass", note: "women's wellness" },
  { id: "watermelonrosepress", name: "Watermelon Rose Press", glass: "Wine glass", note: "floral, summer" },
  { id: "tamarindgingerfizz", name: "Tamarind Ginger Fizz", glass: "Highball", note: "digestive, after a meal" },
  { id: "grapeseabuck", name: "Grape Sea Buck", glass: "Collins glass", note: "men's recovery" },
  { id: "coconutlimehydrator", name: "Coconut Lime Hydrator", glass: "Tall glass", note: "unisex hydration" },
];

beforeEach(() => {
  const kept = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, String(value)),
      removeItem: (key: string) => void kept.delete(key),
      clear: () => kept.clear(),
      key: (index: number) => Array.from(kept.keys())[index] ?? null,
      get length() {
        return kept.size;
      },
    },
  });
});

it("adds ten new healthy drinks, each whole and unlike the others", () => {
  const ids = NEW_DRINKS.map((drink) => drink.id);
  expect(new Set(ids).size).toBe(10);

  for (const { id, name } of NEW_DRINKS) {
    const recipe = RECIPES.find((item) => item.id === id);
    expect(recipe, `${id} is missing`).toBeTruthy();
    expect(recipe!.name).toBe(name);
    // Every soft drink is one 16 oz tall glass, ice included.
    expect(recipe!.glass).toBe("Tall glass");
    // Non-alcoholic, so the book lists it for everyone.
    expect(recipe!.na).toBe(true);
    expect(recipe!.ing.length).toBeGreaterThanOrEqual(3);
    expect(recipe!.steps.length).toBeGreaterThanOrEqual(2);
    // And it reads Healthy from its own ingredients.
    expect(characterOf(recipe!.ing).healthy, `${id} is not healthy`).toBe(true);
  }

  // No two of them share an ingredient list.
  const shapes = new Set(NEW_DRINKS.map(({ id }) => RECIPES.find((item) => item.id === id)!.ing.map((item) => item.n).join("|")));
  expect(shapes.size).toBe(10);
});

it("shows all ten in the Healthy category of the book", () => {
  const picked: string[] = [];
  render(<PourApp drinkId="__playground" filter="healthy" onPick={(id) => picked.push(id)} onHome={() => {}} onFilter={() => {}} />);
  const listed = Array.from(document.querySelectorAll(".all-drink-entry"))
    .map((entry) => entry.querySelector("strong")?.textContent ?? "");

  for (const { name } of NEW_DRINKS) expect(listed).toContain(name);
  // The category is still exactly the drinks that read healthy, old and new.
  expect(listed.sort()).toEqual(RECIPES.filter((recipe) => characterOf(recipe.ing).healthy).map((recipe) => recipe.name).sort());

  // Picking one asks for it, and it is not behind a price.
  fireEvent.click(screen.getByRole("button", { name: "Kiwi Spinach Starter" }));
  expect(picked).toEqual(["kiwispinachstarter"]);
  expect(screen.queryByText(/\$0\.99 one time/)).toBeNull();
});
