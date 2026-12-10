import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PourApp } from "@/components/pour/PourApp";

function renderApp() {
  return render(
    <PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />,
  );
}

// The drinks game sits at the top of the rail and the recipe book is its first
// screen, so the rail's round button brings the playground back.
describe("pour playground and recipe book", () => {
  it("shows the recipe book first, with no book button inside the playground", () => {
    renderApp();
    expect(screen.getByRole("heading", { name: /recipes/i })).toBeTruthy();
    // The book has no back button of its own: the rail's round button leaves it.
    fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
    expect(screen.getByRole("heading", { name: /build a custom drink/i })).toBeTruthy();
    expect(screen.queryAllByRole("button", { name: /browse drink recipes/i })).toHaveLength(0);
    // The playground pins itself to the phone frame.
    expect(document.querySelector(".pour.frame-open .custom-inline")).toBeTruthy();
  });

  it("opens the playground from the rail's round button", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Pour Playground" }));
    expect(screen.getByRole("heading", { name: /build a custom drink/i })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /recipes/i })).toBeNull();
  });
});
