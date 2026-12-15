import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

let visibility: DocumentVisibilityState = "visible";
Object.defineProperty(document, "visibilityState", {
  configurable: true,
  get: () => visibility,
});

const hideAndShow = (awayMs: number) => {
  visibility = "hidden";
  fireEvent(document, new Event("visibilitychange"));
  act(() => {
    vi.advanceTimersByTime(awayMs);
  });
  visibility = "visible";
  fireEvent(document, new Event("visibilitychange"));
};

afterEach(() => {
  visibility = "visible";
});

const openCommunityAndDrink = () => {
  fireEvent.click(screen.getAllByRole("button", { name: /^Community$/ })[0]!);
  act(() => {
    vi.advanceTimersByTime(400);
  });
  fireEvent.click(screen.getAllByRole("button", { name: /Cucumber Rose Water/ })[0]!);
};

const renderApp = (onRecipes: () => void) =>
  render(
    <PourApp
      drinkId=""
      filter="all"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
      onRecipes={onRecipes}
    />,
  );

// A quick switch keeps your place, so a share sheet or a call loses nothing.
it("keeps the drink when the app comes back quickly", () => {
  vi.useFakeTimers();
  localStorage.setItem("pourPlus", "1");
  const onRecipes = vi.fn();
  renderApp(onRecipes);
  openCommunityAndDrink();
  expect(screen.queryByRole("heading", { name: "Recipes" })).toBeNull();

  hideAndShow(5_000);

  // The drink is still in front, and the address was not touched.
  expect(screen.queryByRole("heading", { name: "Recipes" })).toBeNull();
  expect(onRecipes).not.toHaveBeenCalled();
});

// A drink on the bench survives a long absence, pours and all.
it("keeps a half-made drink when the app comes back after a long absence", () => {
  vi.useFakeTimers();
  localStorage.setItem("pourPlus", "1");
  const onRecipes = vi.fn();
  render(
    <PourApp
      drinkId="__playground"
      filter="all"
      onPick={() => {}}
      onHome={() => {}}
      onFilter={() => {}}
      onRecipes={onRecipes}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
  // A free pour, so no Pour Plus panel opens over the bench.
  fireEvent.click(screen.getAllByRole("button", { name: "Add Lime juice" })[0]!);
  const fillBefore = document.querySelector(".custom-fill")?.textContent ?? "";
  expect(fillBefore).not.toBe("");

  hideAndShow(6 * 60 * 1000);

  // The start rule stood aside, so the bench still holds the drink.
  expect(onRecipes).not.toHaveBeenCalled();
  expect(screen.getByRole("heading", { name: "Build a custom drink" })).toBeTruthy();
  expect(document.querySelector(".custom-fill")?.textContent).toBe(fillBefore);
});

// Any layer above the book goes away too, not just a drink.
it("closes a side-menu layer and shows the book after a long absence", () => {
  vi.useFakeTimers();
  const onRecipes = vi.fn();
  renderApp(onRecipes);
  fireEvent.click(screen.getByRole("button", { name: "Add a custom drink to the side menu" }));
  expect(screen.getByRole("dialog", { name: "Add drinks to the side menu" })).toBeTruthy();

  hideAndShow(6 * 60 * 1000);

  expect(screen.queryByRole("dialog", { name: "Add drinks to the side menu" })).toBeNull();
  expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  expect(onRecipes).toHaveBeenCalledTimes(1);
});

// A purchase in front is not a layer the start rule may close.
it("keeps the Pour Plus panel when the app comes back after a long absence", () => {
  vi.useFakeTimers();
  // A fresh browser: an unlocked one would open the Boozy list, not the offer.
  localStorage.clear();
  const onRecipes = vi.fn();
  renderApp(onRecipes);
  // Boozy is behind Pour Plus, so its locked chip opens the purchase panel.
  fireEvent.click(screen.getAllByRole("button", { name: "Boozy" })[0]!);
  expect(document.querySelector(".modal.open")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Not now" })).toBeTruthy();

  hideAndShow(6 * 60 * 1000);

  expect(screen.getByRole("button", { name: "Not now" })).toBeTruthy();
  expect(onRecipes).not.toHaveBeenCalled();
});

// After a real absence the app opens on the Recipes book again.
it("shows the Recipes book when the app comes back after a long absence", () => {
  vi.useFakeTimers();
  localStorage.setItem("pourPlus", "1");
  const onRecipes = vi.fn();
  renderApp(onRecipes);
  openCommunityAndDrink();
  expect(screen.queryByRole("heading", { name: "Recipes" })).toBeNull();

  hideAndShow(6 * 60 * 1000);

  // The book is in front again, titled Recipes, and the address went with it.
  expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  expect(screen.queryByRole("heading", { name: /^(Most loved|Most recent)$/ })).toBeNull();
  expect(onRecipes).toHaveBeenCalledTimes(1);
});

// A live game is a layer above the book too: the reset closes it without a confirm.
it("closes a live Pour Together game and shows the Recipes book after a long absence", () => {
  vi.useFakeTimers();
  localStorage.setItem("pourPlus", "1");
  const onRecipes = vi.fn();
  renderApp(onRecipes);
  fireEvent.click(screen.getAllByRole("button", { name: "Pour Together" })[0]!);
  fireEvent.click(screen.getByRole("button", { name: "Play casual pour" }));
  fireEvent.click(screen.getByRole("button", { name: "Start pouring" }));
  expect(document.querySelector(".together-screen")).toBeTruthy();

  hideAndShow(6 * 60 * 1000);

  expect(document.querySelector(".together-screen")).toBeNull();
  expect(document.querySelector(".together-confirm")).toBeNull();
  expect(screen.getByRole("heading", { name: "Recipes" })).toBeTruthy();
  expect(onRecipes).toHaveBeenCalledTimes(1);
});
