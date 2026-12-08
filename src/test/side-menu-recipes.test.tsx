import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

const renderApp = () =>
  render(<PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);

it("adds a recipe from the Recipes page to the side menu with the plus button", () => {
  renderApp();
  // The plus opens a picker of recipes, not a custom-drink shortcut.
  fireEvent.click(screen.getByRole("button", { name: "Add a custom drink to the side menu" }));
  const picker = screen.getByRole("dialog", { name: "Add drinks to the side menu" });
  expect(within(picker).queryByText("Build a custom drink")).toBeNull();

  fireEvent.click(within(picker).getByRole("button", { name: "Add Margarita to the side menu" }));
  expect(within(picker).getByRole("button", { name: "Remove Margarita from the side menu" })).toBeTruthy();

  // It shows up under Recipes in the rail, and opens that drink.
  const shortcuts = screen.getByRole("group", { name: "Pinned recipes" });
  expect(within(shortcuts).getByRole("button", { name: "Open Margarita" })).toBeTruthy();

  // Taking it off asks first, from the picker too.
  fireEvent.click(within(picker).getByRole("button", { name: "Remove Margarita from the side menu" }));
  // (Its name comes from a heading id, which jsdom does not resolve, so match the text.)
  const confirm = screen.getAllByRole("alertdialog").find((dialog) => /Remove Margarita\?/.test(dialog.textContent ?? ""))!;
  expect(confirm).toBeTruthy();
  fireEvent.click(within(confirm).getByRole("button", { name: "Remove from sidebar" }));
  expect(screen.queryByRole("group", { name: "Pinned recipes" })).toBeNull();
});

it("keeps the recipes picker to the book's drinks, and offers a way into the book", () => {
  renderApp();
  fireEvent.click(screen.getByRole("button", { name: "Add a custom drink to the side menu" }));
  const picker = screen.getByRole("dialog", { name: "Add drinks to the side menu" });
  const options = within(picker).getAllByRole("button", { name: / to the side menu$/ });
  expect(options.length).toBeGreaterThan(100);
  expect(within(picker).getByRole("button", { name: "Browse recipes" })).toBeTruthy();
});

it("asks before a recipe leaves the side menu, and keeps it if you say no", () => {
  renderApp();
  fireEvent.click(screen.getByRole("button", { name: "Add a custom drink to the side menu" }));
  const picker = screen.getByRole("dialog", { name: "Add drinks to the side menu" });
  fireEvent.click(within(picker).getByRole("button", { name: "Add Negroni Sbagliato to the side menu" }));
  fireEvent.click(within(picker).getByRole("button", { name: "Close drink picker" }));

  const shortcuts = screen.getByRole("group", { name: "Pinned recipes" });
  fireEvent.click(within(shortcuts).getByRole("button", { name: "Remove Negroni Sbagliato from the side menu" }));

  // The question says what it removes, and that the recipe itself stays.
  const confirm = screen.getAllByRole("alertdialog").find((dialog) => /Remove Negroni Sbagliato\?/.test(dialog.textContent ?? ""))!;
  expect(confirm).toBeTruthy();
  expect(confirm.textContent).toContain("stays in the Recipes book");

  // Saying no leaves the shortcut in place.
  fireEvent.click(within(confirm).getByRole("button", { name: "Keep it" }));
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(within(screen.getByRole("group", { name: "Pinned recipes" })).getByRole("button", { name: "Open Negroni Sbagliato" })).toBeTruthy();
});
