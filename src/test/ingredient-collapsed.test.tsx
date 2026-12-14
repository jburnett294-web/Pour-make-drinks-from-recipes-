import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

it("opens the playground with every ingredient list collapsed", () => {
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));

  const lists = Array.from(document.querySelectorAll<HTMLDetailsElement>(".custom-splashes > .custom-ingredient-group"));
  expect(lists.length).toBeGreaterThan(5);
  expect(lists.filter((list) => list.open)).toHaveLength(0);
  // Every closed list has its contents inside a closed <details>, which the browser hides.
  for (const list of lists) expect(list.open).toBe(false);

  // One tap opens a list, and its ingredient buttons appear inside it.
  // (Juices, not Liquors: the spirits ask for Pour Plus first.)
  fireEvent.click(screen.getByText("Juices"));
  const open = Array.from(document.querySelectorAll<HTMLDetailsElement>(".custom-ingredient-group")).filter((list) => list.open);
  expect(open).toHaveLength(1);
  expect(open[0]!.querySelector("summary")?.textContent).toContain("Juices");
  expect(open[0]!.querySelector(".custom-splash")).toBeTruthy();

  // A second tap closes it again.
  fireEvent.click(screen.getByText("Juices"));
  expect(Array.from(document.querySelectorAll<HTMLDetailsElement>(".custom-ingredient-group")).filter((list) => list.open)).toHaveLength(0);

  // Closing the whole window closes the group inside it.
  fireEvent.click(screen.getByRole("button", { name: "Mixology" }));
  expect(document.querySelector(".custom-ingredients-window")!.classList.contains("open")).toBe(true);
  fireEvent.click(screen.getByText("Juices"));
  expect(document.querySelectorAll<HTMLDetailsElement>(".custom-ingredient-group[open]")).toHaveLength(1);

  fireEvent.click(screen.getByRole("button", { name: "Close Mixology" }));
  expect(document.querySelector(".custom-ingredients-window")!.classList.contains("open")).toBe(false);
  expect(document.querySelectorAll<HTMLDetailsElement>(".custom-ingredient-group[open]")).toHaveLength(0);
});
