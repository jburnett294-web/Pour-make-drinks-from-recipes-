import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

const openLab = () => {
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: /Back to the Pour Playground/ }));
  fireEvent.click(screen.getByText("Ice"));
};

const fill = () => document.querySelector(".custom-fill")?.textContent ?? "";
const iceChip = (label: string) =>
  within(screen.getByRole("group", { name: "How much each tap adds in Ice" })).getByRole("button", { name: label });

it("fills the glass with ice: a cup is eight ounces, half a cup is four", () => {
  openLab();
  expect(fill()).toBe("0 / 18 oz capacity");

  fireEvent.click(iceChip("+1 cup"));
  fireEvent.click(screen.getByRole("button", { name: /Add 1 cup of Crushed ice/ }));
  expect(fill()).toBe("8 / 18 oz capacity");

  fireEvent.click(iceChip("+½ cup"));
  fireEvent.click(screen.getByRole("button", { name: /Add ½ cup of Cubed ice/ }));
  expect(fill()).toBe("12 / 18 oz capacity");
});

it("reaches a glass line with ice alone, so ice can be served", () => {
  openLab();
  // Six ounces of ice is the Martini line.
  fireEvent.click(iceChip("+½ cup"));
  fireEvent.click(screen.getByRole("button", { name: /Add ½ cup of Crushed ice/ }));
  expect(fill()).toBe("4 / 18 oz capacity");
  expect((screen.getByRole("button", { name: /^Serve$/ }) as HTMLButtonElement).disabled).toBe(true);

  fireEvent.click(screen.getByRole("button", { name: /Add ½ cup of Crushed ice/ }));
  expect(fill()).toBe("8 / 18 oz capacity");
  const serve = screen.getByRole("button", { name: /^Serve$/ }) as HTMLButtonElement;
  expect(serve.disabled).toBe(false);
  fireEvent.click(serve);
  expect(document.querySelector(".custom-feedback")?.textContent).toContain("Rocks pour ready");
});
