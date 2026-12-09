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

  fireEvent.click(within(picker).getByRole("button", { name: "Add Dirty Cherry Cola to the side menu" }));
  expect(
    within(picker).getByRole("button", { name: "Remove Dirty Cherry Cola from the side menu" }),
  ).toBeTruthy();

  // It shows up under Recipes in the rail, and opens that drink.
  const shortcuts = screen.getByRole("group", { name: "Pinned recipes" });
  expect(within(shortcuts).getByRole("button", { name: "Open Dirty Cherry Cola" })).toBeTruthy();

  // Taking it off asks first, from the picker too.
  fireEvent.click(within(picker).getByRole("button", { name: "Remove Dirty Cherry Cola from the side menu" }));
  // (Its name comes from a heading id, which jsdom does not resolve, so match the text.)
  const confirm = screen.getAllByRole("alertdialog").find((dialog) =>
    /Remove Dirty Cherry Cola\?/.test(dialog.textContent ?? ""),
  )!;
  expect(confirm).toBeTruthy();
  fireEvent.click(within(confirm).getByRole("button", { name: "Remove from sidebar" }));
  expect(screen.queryByRole("group", { name: "Pinned recipes" })).toBeNull();
});

it("keeps the recipes picker to the book's drinks, with no way into the book", () => {
  renderApp();
  fireEvent.click(screen.getByRole("button", { name: "Add a custom drink to the side menu" }));
  const picker = screen.getByRole("dialog", { name: "Add drinks to the side menu" });
  const options = within(picker).getAllByRole("button", { name: / to the side menu$/ });
  // The free app's own drinks, and nothing else from the app.
  expect(options).toHaveLength(40);
  // The search is the only tool: the button that led into the book is gone.
  expect(within(picker).queryByRole("button", { name: "Browse recipes" })).toBeNull();
  expect(within(picker).getByLabelText("Search recipes to add")).toBeTruthy();
});

it("puts the picker away when you tap outside it", () => {
  renderApp();
  fireEvent.click(screen.getByRole("button", { name: "Add a custom drink to the side menu" }));
  expect(screen.getByRole("dialog", { name: "Add drinks to the side menu" })).toBeTruthy();

  fireEvent.pointerDown(document.body);
  expect(screen.queryByRole("dialog", { name: "Add drinks to the side menu" })).toBeNull();
});

it("narrows the drinks with the search beside the heading", () => {
  renderApp();
  fireEvent.click(screen.getByRole("button", { name: "Add a custom drink to the side menu" }));
  const picker = screen.getByRole("dialog", { name: "Add drinks to the side menu" });
  const names = () =>
    Array.from(picker.querySelectorAll<HTMLButtonElement>(".custom-pin-option")).map(
      (button) => button.getAttribute("aria-label") ?? "",
    );
  expect(names().length).toBeGreaterThan(1);

  fireEvent.change(within(picker).getByLabelText("Search recipes to add"), {
    target: { value: "cherry" },
  });
  expect(names().length).toBeGreaterThan(0);
  expect(names().every((name) => /cherry/i.test(name))).toBe(true);

  fireEvent.change(within(picker).getByLabelText("Search recipes to add"), {
    target: { value: "zzzz" },
  });
  expect(names()).toHaveLength(0);
  expect(within(picker).getByText(/No recipes match/)).toBeTruthy();
});

it("asks before a recipe leaves the side menu, and keeps it if you say no", () => {
  renderApp();
  fireEvent.click(screen.getByRole("button", { name: "Add a custom drink to the side menu" }));
  const picker = screen.getByRole("dialog", { name: "Add drinks to the side menu" });
  fireEvent.click(within(picker).getByRole("button", { name: "Add Dirty Ginger Ale to the side menu" }));
  // There is no × in its heading: a tap outside puts it away.
  expect(within(picker).queryByRole("button", { name: /close/i })).toBeNull();
  fireEvent.pointerDown(document.body);

  const shortcuts = screen.getByRole("group", { name: "Pinned recipes" });
  fireEvent.click(within(shortcuts).getByRole("button", { name: "Remove Dirty Ginger Ale from the side menu" }));

  // The question says what it removes, and that the recipe itself stays.
  const confirm = screen.getAllByRole("alertdialog").find((dialog) =>
    /Remove Dirty Ginger Ale\?/.test(dialog.textContent ?? ""),
  )!;
  expect(confirm).toBeTruthy();
  expect(confirm.textContent).toContain("stays in the Recipes book");

  // Saying no leaves the shortcut in place.
  fireEvent.click(within(confirm).getByRole("button", { name: "Keep it" }));
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(
    within(screen.getByRole("group", { name: "Pinned recipes" })).getByRole("button", {
      name: "Open Dirty Ginger Ale",
    }),
  ).toBeTruthy();
});
