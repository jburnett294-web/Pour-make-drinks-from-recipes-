import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

const openLab = () => {
  // Pour Plus is on: a spirit cannot go in the glass without it.
  localStorage.setItem("pourPlus", "1");
  // Close the All drinks book to get to the playground behind it.
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: /Back to the Pour Playground/ }));
  expect(screen.getByRole("heading", { name: "Build a custom drink" })).toBeTruthy();
};

// The ingredient buttons are named by the amount each tap adds, e.g. "Add 0.5 oz of Lime juice".
const add = (ingredient: string) =>
  fireEvent.click(screen.getByRole("button", { name: new RegExp(`Add [\\d.]+ oz of ${ingredient}`) }));

const marks = () => ({
  healthy: screen.getByLabelText(/^Healthy drink$|^Not healthy$/),
  boozy: screen.getByLabelText(/^Boozy drink$|^Not boozy$/),
  sweet: screen.getByLabelText(/^Sweet drink$|^Not sweet$/),
});

it("sits the three marks above Shake and Stir", () => {
  openLab();
  const group = screen.getByRole("group", { name: "What this mix is" });
  const shake = screen.getByRole("button", { name: /^Shake$/ });
  const stir = screen.getByRole("button", { name: /^Stir$/ });
  // Both in the page, in the order marks, Shake, Stir.
  const order = [shake, stir, group].map((node) => Array.from(document.querySelectorAll("*")).indexOf(node));
  expect(order[2]).toBeLessThan(order[0]!);
  expect(order[0]).toBeLessThan(order[1]!);
  expect(group.querySelectorAll(".custom-character-mark")).toHaveLength(3);
  // All three share one row of the action block.
  expect(group.parentElement).toBe(shake.closest(".custom-mix-actions")!.parentElement);
});

it("lights healthy for a juice and boozy for a spirit", () => {
  openLab();
  // Nothing in the glass yet: nothing lit.
  expect(marks().healthy.getAttribute("aria-label")).toBe("Not healthy");

  add("Lime juice");
  add("Simple syrup");
  expect(marks().healthy.getAttribute("aria-label")).toBe("Healthy drink");
  // Juice and syrup are healthy, but they are not a sweet drink on their own.
  expect(marks().sweet.getAttribute("aria-label")).toBe("Not sweet");
  expect(marks().boozy.getAttribute("aria-label")).toBe("Not boozy");

  // A spirit makes it boozy, and no longer healthy.
  add("Vodka");
  expect(marks().boozy.getAttribute("aria-label")).toBe("Boozy drink");
  expect(marks().healthy.getAttribute("aria-label")).toBe("Not healthy");
  expect(marks().sweet.getAttribute("aria-label")).toBe("Sweet drink");
});
