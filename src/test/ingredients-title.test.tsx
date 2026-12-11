import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

it("opens the ingredient list in its own window over the page", () => {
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

  // The two field titles stay on the page.
  const labels = Array.from(document.querySelectorAll(".custom-controls .custom-name-label")).map(
    (label) => label.textContent,
  );
  expect(labels).toEqual(["Name your drink", "Mixology Assistant"]);

  const trigger = screen.getByRole("button", { name: "Pour Solo" });
  const windowEl = document.querySelector<HTMLElement>(".custom-ingredients-window");
  expect(windowEl).toBeTruthy();
  expect(windowEl?.classList.contains("open")).toBe(false);

  fireEvent.click(trigger);
  expect(windowEl?.classList.contains("open")).toBe(true);
  expect(screen.getByRole("dialog", { name: "Pour Solo" })).toBe(windowEl);
  // The glass floats at the top of the same window.
  expect(windowEl?.querySelector(".custom-ingredients-glass")).toBeTruthy();
  // Manual mixing is its own section inside the window, not under the assistant.
  const solo = windowEl?.querySelector(".custom-solo");
  expect(solo).toBeTruthy();
  expect(solo?.contains(screen.getByRole("button", { name: /^Shake$/ }))).toBe(true);
  expect(solo?.contains(screen.getByRole("button", { name: /^Serve$/ }))).toBe(true);
  expect(solo?.contains(document.querySelector(".custom-feedback"))).toBe(true);

  // The search sits inside the window, above the scrolling list.
  const search = screen.getByLabelText("Search ingredients");
  expect(windowEl?.contains(search)).toBe(true);
  const list = windowEl?.querySelector(".custom-splashes");
  expect(list).toBeTruthy();
  expect(screen.getByRole("group", { name: "Ingredients" })).toBe(list);

  // Clicking inside the window keeps it open.
  fireEvent.click(screen.getByText("Juices"));
  expect(windowEl?.classList.contains("open")).toBe(true);

  // The background closes the window.
  fireEvent.click(document.querySelector(".custom-ingredients-scrim")!);
  expect(windowEl?.classList.contains("open")).toBe(false);

  // Escape closes it too.
  fireEvent.click(trigger);
  expect(windowEl?.classList.contains("open")).toBe(true);
  fireEvent.keyDown(document, { key: "Escape" });
  expect(windowEl?.classList.contains("open")).toBe(false);
});
