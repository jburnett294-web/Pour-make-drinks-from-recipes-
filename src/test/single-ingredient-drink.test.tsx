import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

const openLab = () => {
  // Pour Plus is on: a spirit cannot go in the glass without it.
  localStorage.setItem("pourPlus", "1");
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: /Back to the Pour Playground/ }));
};

const serve = () => screen.getByRole("button", { name: /^Serve$/ }) as HTMLButtonElement;
const add = (label: RegExp) => fireEvent.click(screen.getByRole("button", { name: label }));
// The amount chips live inside the list they belong to.
const amountChip = (group: string, label: string) =>
  within(screen.getByRole("group", { name: `How much each tap adds in ${group}` })).getByRole("button", { name: label });

it("serves a drink that reaches the Martini line, even made of one ingredient", () => {
  openLab();
  expect(serve().disabled).toBe(true);

  // Six ounces of bourbon is exactly the Martini line.
  fireEvent.click(screen.getByText("Liquors"));
  fireEvent.click(amountChip("Liquors", "+2 oz"));
  for (let tap = 0; tap < 3; tap += 1) add(/Add 2 oz of Bourbon/);
  expect(document.querySelector(".custom-fill")?.textContent).toBe("6 / 18 oz capacity");
  expect(serve().disabled).toBe(false);
  fireEvent.click(serve());
  expect(document.querySelector(".custom-feedback")?.textContent).toContain("Martini pour ready");
});

it("will not serve before a glass line is reached", () => {
  openLab();
  // A half ounce fills nothing.
  fireEvent.click(screen.getByText("Liquors"));
  fireEvent.click(amountChip("Liquors", "+0.5 oz"));
  add(/Add 0.5 oz of Bourbon/);
  expect(document.querySelector(".custom-fill")?.textContent).toBe("0.5 / 18 oz capacity");
  expect(serve().disabled).toBe(true);

  // Shaker ice is strained out, so half a cup still leaves the drink at half an ounce.
  fireEvent.click(screen.getByText("Ice"));
  add(/Add \S+ cup of Crushed ice/);
  expect(document.querySelector(".custom-fill")?.textContent).toBe("0.5 / 18 oz capacity");
  expect(serve().disabled).toBe(true);

  // Past six ounces the drink can be served; between lines it goes in the custom glass.
  fireEvent.click(screen.getByText("Liquors"));
  fireEvent.click(amountChip("Liquors", "+2 oz"));
  add(/Add 2 oz of Bourbon/);
  expect(document.querySelector(".custom-fill")?.textContent).toBe("2.5 / 18 oz capacity");
  add(/Add 2 oz of Bourbon/);
  expect(document.querySelector(".custom-fill")?.textContent).toBe("4.5 / 18 oz capacity");
  expect(serve().disabled).toBe(true);
  add(/Add 2 oz of Bourbon/);
  expect(document.querySelector(".custom-fill")?.textContent).toBe("6.5 / 18 oz capacity");
  // Between lines, it is served in the custom glass.
  expect(serve().disabled).toBe(false);
  fireEvent.click(serve());
  expect(document.querySelector(".custom-feedback")?.textContent).toContain("Custom glass pour ready");
});
