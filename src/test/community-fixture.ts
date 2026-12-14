// The app now shows only real shared drinks on the community board. These tests
// seed the board from the recipe list, so ranking, buying and the maker card keep
// their coverage without any simulated maker in the app itself.
import { RECIPES } from "@/lib/recipes";

const ML_PER_OZ = 29.5735;

export function seedCommunity(): void {
  const shared = RECIPES.filter((recipe) => recipe.cat === "comm");
  const drinks = shared.map((recipe, index) => {
    let ounces = 0;
    const ingredients = recipe.ing.map((item, position) => {
      const liquid = item.u === "ml" ? item.a / ML_PER_OZ : 0;
      ounces += liquid;
      return {
        id: `${recipe.id}-${position}`,
        label: item.n,
        color: item.c ?? "#c9a24d",
        ounces: Math.round(liquid * 10) / 10,
      };
    });
    return {
      id: recipe.id,
      name: recipe.name,
      by: recipe.by ?? "@pourhouse",
      ingredients,
      totalOz: Math.round(ounces * 10) / 10,
      glass: recipe.glass,
      method: index % 2 === 0 ? ("shake" as const) : ("stir" as const),
      steps: recipe.steps,
      character: recipe.character ?? { healthy: false, sweet: !recipe.na, boozy: !recipe.na },
      // Varied counts, so the four rankings never fall into one order.
      likes: (index * 37) % 97,
      downloads: (index * 53) % 89,
      addedAt: Date.UTC(2025, 0, 1) + index * 60000,
    };
  });
  window.localStorage.setItem("pourCloudDrinks", JSON.stringify(drinks));
}
