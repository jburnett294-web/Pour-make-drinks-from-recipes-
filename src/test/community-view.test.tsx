import { fireEvent, render } from "@testing-library/react";
import { useState } from "react";
import { expect, it } from "vitest";

import { PourApp } from "@/components/pour/PourApp";

// A community drink is a finished pour: the glass is full, and there is nothing to add.

function App() {
  const [drink, setDrink] = useState("");
  return (
    <PourApp
      drinkId={drink}
      filter="comm"
      onPick={setDrink}
      onHome={() => {}}
      onFilter={() => {}}
    />
  );
}

const openCommunityDrink = () => {
  localStorage.setItem("pourPlus", "1");
  render(<App />);
  const card = [...document.querySelectorAll("button")].find((button) =>
    button.textContent?.includes("Cucumber Rose Water"),
  );
  fireEvent.click(card!);
};

it("fills the glass of a community drink", () => {
  openCommunityDrink();
  // Every liquid in the recipe has a layer in the glass.
  expect(document.querySelectorAll(".layer").length).toBeGreaterThan(0);
  expect(document.querySelector(".status")?.textContent).toContain("Ready to serve");
});

it("shows no add buttons and no step boxes on a community drink", () => {
  openCommunityDrink();
  expect(document.querySelectorAll('input[type="checkbox"]').length).toBe(0);
  // The panel has no Add or Added button at all.
  expect(document.querySelectorAll(".panel .btn").length).toBe(0);
  // Nothing to empty either: the glass is a picture of the drink.
  expect(document.querySelector(".reset")).toBeNull();
});
