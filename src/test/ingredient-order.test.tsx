import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

it("keeps the wines and vermouths with the other alcohol", () => {
  render(
    <PourApp
      drinkId="__playground"
      filter="all"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));

  const groups = Array.from(
    document.querySelectorAll(".custom-splashes .custom-ingredient-group"),
  ).map((group) => group.querySelector("summary")?.textContent?.trim() ?? "");
  const at = (label: string) => groups.indexOf(label);

  // Up with the spirits: after Liqueurs, and well above the soft ingredients.
  expect(groups).toContain("Wines & vermouths");
  expect(at("Wines & vermouths")).toBeGreaterThan(at("Liqueurs"));
  expect(at("Wines & vermouths")).toBeLessThan(at("Juices"));
  expect(at("Wines & vermouths")).toBeLessThan(at("Syrups & sweeteners"));
  // Ice sits above the pours, and the soft ingredients follow it.
  expect(at("Ice")).toBeLessThan(at("Juices"));
  expect(at("Ice")).toBeGreaterThan(at("Bitters"));
  // Non-liquid ingredients and garnishes sit at the bottom after liquids.
  for (const liquid of [
    "Liquors",
    "Liqueurs",
    "Wines & vermouths",
    "Bitters",
    "Juices",
    "Mixers",
    "Syrups & sweeteners",
    "Other essentials",
  ]) {
    for (const nonLiquid of ["Seasonings", "Garnishes"]) {
      expect(at(nonLiquid)).toBeGreaterThan(at(liquid));
    }
  }
  // The herbs share the garnishes group: one list, with the Garnishes title.
  expect(groups).not.toContain("Herbs");
  const garnishGroup = Array.from(
    document.querySelectorAll<HTMLElement>(".custom-splashes .custom-ingredient-group"),
  ).find((group) => group.querySelector("summary")?.textContent?.trim() === "Garnishes")!;
  const garnishLabels = Array.from(garnishGroup.querySelectorAll(".custom-splash span")).map(
    (node) => node.textContent ?? "",
  );
  for (const herb of ["Basil leaves", "Mint leaves", "Rosemary sprig", "Thyme sprig"]) {
    expect(garnishLabels).toContain(herb);
  }
  // Listed once only.
  expect(groups.filter((label) => label === "Wines & vermouths")).toHaveLength(1);

  // The four alcohol groups sit together in their own section of the list.
  const section = document.querySelector<HTMLElement>(".custom-splashes > .custom-ingredient-section")!;
  expect(section.querySelector("summary")?.textContent).toContain("Alcohol");
  const inSection = Array.from(section.querySelectorAll(".custom-ingredient-group")).map(
    (group) => group.querySelector("summary")?.textContent?.trim() ?? "",
  );
  expect(inSection).toEqual(["Liquors", "Liqueurs", "Wines & vermouths", "Bitters"]);
});

it("shows the Alcohol heading green for a subscriber and grey while it is locked", () => {
  const label = () => {
    render(
      <PourApp
        drinkId="__playground"
        filter="all"
        onPick={() => {}}
        onHome={() => {}}
        onFilter={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
    return document.querySelector<HTMLElement>(".custom-ingredient-section > summary span")!;
  };

  // No Pour Plus: the heading is grey, like the rest of what the paywall holds.
  expect(label().className).toContain("locked");
  cleanup();

  localStorage.setItem("pourPlus", "1");
  expect(label().className).toContain("unlocked");
  localStorage.removeItem("pourPlus");
  cleanup();
});

it("finds an ingredient from the search above the groups", () => {
  render(
    <PourApp
      drinkId="__playground"
      filter="all"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
  // Before typing, the list shows its groups and no search results.
  expect(document.querySelector(".custom-ingredient-section")).toBeTruthy();

  const search = screen.getByLabelText("Search ingredients");
  fireEvent.change(search, { target: { value: "gin" } });
  const found = Array.from(document.querySelectorAll(".custom-splash")).map(
    (button) => button.textContent ?? "",
  );
  expect(found.length).toBeGreaterThan(0);
  expect(found.some((text) => /Gin/.test(text))).toBe(true);
  // The list keeps its groups, and the group that holds the match opens.
  expect(document.querySelector(".custom-ingredient-section")).toBeTruthy();
  expect(document.querySelector<HTMLDetailsElement>('[data-ingredient-group="liquors"]')?.open).toBe(
    true,
  );

  fireEvent.change(search, { target: { value: "zzzz" } });
  expect(screen.getByText(/No ingredients match/)).toBeTruthy();

  // Clearing the box brings the groups back.
  fireEvent.change(search, { target: { value: "" } });
  expect(document.querySelector(".custom-ingredient-section")).toBeTruthy();
});

it("keeps the whole alcohol section shut until Pour Plus is on", () => {
  render(
    <PourApp
      drinkId="__playground"
      filter="all"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));

  const section = document.querySelector<HTMLDetailsElement>(".custom-ingredient-section")!;
  expect(section.open).toBe(false);

  // A tap asks for Pour Plus, and leaves the section closed.
  fireEvent.click(section.querySelector<HTMLElement>("summary")!);
  expect(section.open).toBe(false);
  expect(document.querySelector(".modal.open")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Not now" }));
  expect(document.querySelector(".modal.open")).toBeNull();

  // With Pour Plus it opens on a tap.
  localStorage.setItem("pourPlus", "1");
  cleanup();
  render(
    <PourApp
      drinkId="__playground"
      filter="all"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
  const openSection = document.querySelector<HTMLDetailsElement>(".custom-ingredient-section")!;
  expect(openSection.open).toBe(true);
  fireEvent.click(openSection.querySelector<HTMLElement>("summary")!);
  expect(openSection.open).toBe(false);
  localStorage.removeItem("pourPlus");
  cleanup();
});

it("offers the ingredient name the search is spelling", () => {
  localStorage.setItem("pourPlus", "1");
  render(
    <PourApp
      drinkId="__playground"
      filter="all"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
  fireEvent.click(document.querySelector(".custom-ingredients-dropdown > summary")!);
  const search = screen.getByLabelText("Search ingredients") as HTMLInputElement;
  fireEvent.change(search, { target: { value: "teq" } });

  // The search box offers the bar name, like the sentence box does.
  const chip = document.querySelector<HTMLButtonElement>(".custom-search-spell .custom-spell");
  expect(chip?.textContent).toBe("tequila");
  fireEvent.click(chip!);
  expect(search.value).toBe("tequila");
  // The tap only fixes the word: the list stays open.
  expect(document.querySelector<HTMLDetailsElement>(".custom-ingredients-dropdown")?.open).toBe(true);

  localStorage.removeItem("pourPlus");
  cleanup();
});

it("keeps the list open when the tap removes the word it used", () => {
  localStorage.setItem("pourPlus", "1");
  render(
    <PourApp
      drinkId="__playground"
      filter="all"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
  fireEvent.click(document.querySelector(".custom-ingredients-dropdown > summary")!);
  fireEvent.change(screen.getByLabelText("Search ingredients"), { target: { value: "teq" } });

  const chip = document.querySelector<HTMLButtonElement>(".custom-search-spell .custom-spell")!;
  // The word goes away as the tap lands, before the page hears the click.
  document.addEventListener("click", () => chip.remove(), { capture: true, once: true });
  fireEvent.click(chip);

  expect(document.querySelector<HTMLDetailsElement>(".custom-ingredients-dropdown")?.open).toBe(true);

  localStorage.removeItem("pourPlus");
  cleanup();
});

it("opens the ice list when the search names the ice group", () => {
  localStorage.setItem("pourPlus", "1");
  render(
    <PourApp
      drinkId="__playground"
      filter="all"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
  fireEvent.click(document.querySelector(".custom-ingredients-dropdown > summary")!);
  fireEvent.change(screen.getByLabelText("Search ingredients"), { target: { value: "ice" } });

  const ice = document.querySelector<HTMLDetailsElement>('[data-ingredient-group="ice"]');
  expect(ice?.open).toBe(true);
  // Ice is its own ingredient at the top of the ice list.
  const plain = ice?.querySelector<HTMLElement>('[data-ingredient="ice"]');
  expect(plain?.textContent).toContain("Ice");
  expect(plain?.getAttribute("aria-label")).toBe("Add ½ cup of Ice");

  localStorage.removeItem("pourPlus");
  cleanup();
});

it("takes the list to the ingredient's own group", () => {
  localStorage.setItem("pourPlus", "1");
  render(
    <PourApp
      drinkId="__playground"
      filter="all"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
  fireEvent.change(screen.getByLabelText("Search ingredients"), { target: { value: "amaretto" } });

  // Amaretto is a liqueur, so the list opens that group in its own place.
  const liqueurs = document.querySelector<HTMLDetailsElement>('[data-ingredient-group="liqueurs"]');
  expect(liqueurs?.open).toBe(true);
  expect(liqueurs?.textContent).toContain("Amaretto");
  // The list keeps its groups; it does not swap to a flat result list.
  expect(document.querySelector(".custom-ingredient-section")).toBeTruthy();
  expect(document.querySelector(".custom-search-group")).toBeNull();

  localStorage.removeItem("pourPlus");
  cleanup();
});
