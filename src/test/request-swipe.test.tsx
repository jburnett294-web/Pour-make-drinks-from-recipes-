import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PourApp } from "@/components/pour/PourApp";

let time = 0;
const clock = vi.spyOn(Date, "now").mockImplementation(() => time);

beforeEach(() => {
  time = 0;
  const kept = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, String(value)),
      removeItem: (key: string) => void kept.delete(key),
      clear: () => kept.clear(),
      key: (index: number) => Array.from(kept.keys())[index] ?? null,
      get length() {
        return kept.size;
      },
    },
  });
  localStorage.setItem("pourPlus", "1");
  render(<PourApp drinkId="__playground" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: /Back to the Pour Playground/ }));
});

afterEach(() => {
  clock.mockImplementation(() => time);
});

const typeRequest = (text: string) => {
  const area = screen.getByLabelText("Tell me what you have") as HTMLTextAreaElement;
  fireEvent.change(area, { target: { value: text } });
  area.setSelectionRange(text.length, text.length);
  fireEvent.select(area);
  expect(document.querySelector(".custom-spell")?.textContent).toBe("orange liqueur");
  return area;
};

// jsdom has no PointerEvent, so send an Event that carries the pointer position.
const pointer = (area: HTMLTextAreaElement, type: string, x: number, y: number) => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperties(event, {
    clientX: { value: x },
    clientY: { value: y },
    pointerId: { value: 1 },
    pointerType: { value: "touch" },
  });
  area.dispatchEvent(event);
};

const flick = (area: HTMLTextAreaElement, ms: number, toX = 230) => {
  pointer(area, "pointerdown", 100, 100);
  time += ms;
  pointer(area, "pointerup", toX, 104);
};

it("puts the suggestion in after a quick, level swipe right", async () => {
  const area = typeRequest("orange li");
  flick(area, 200);
  await waitFor(() => expect(area.value).toBe("orange liqueur"));
});

it("leaves selected text alone when the box is swiped", () => {
  const area = typeRequest("orange li");
  area.setSelectionRange(2, 6);
  flick(area, 200);
  expect(area.value).toBe("orange li");
  expect(area.selectionStart).toBe(2);
});

it("leaves the word alone after a slow drag", () => {
  const area = typeRequest("orange li");
  flick(area, 700);
  expect(area.value).toBe("orange li");
});

it("leaves the word alone after a short swipe", () => {
  const area = typeRequest("orange li");
  flick(area, 200, 170);
  expect(area.value).toBe("orange li");
});
