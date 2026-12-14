import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { PourApp } from "@/components/pour/PourApp";

const openLab = () => {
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
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it("sends an advanced request when Pour Plus is on", async () => {
  localStorage.setItem("pourPlus", "1");
  const answer = {
    kind: "drink" as const,
    message: "Advanced picked a Gimlet.",
    note: "Serve it very cold.",
    plan: {
      name: "Gimlet",
      pours: [
        {
          id: "gin",
          label: "Gin",
          color: "#C5E6D0",
          category: "liquors",
          amount: 1.5,
          known: true,
        },
        {
          id: "lime-juice",
          label: "Lime juice",
          color: "#B7D97A",
          category: "juices",
          amount: 1,
          known: true,
        },
      ],
      totalOz: 2.5,
      method: "shake" as const,
      glass: "Cocktail glass",
      steps: ["Add the gin and lime juice to a shaker.", "Shake with ice.", "Strain into the glass."],
    },
  };
  const fetchMock = vi.fn(async (..._args: Parameters<typeof fetch>) => ({
    ok: true,
    status: 200,
    json: async () => answer,
  }));
  vi.stubGlobal("fetch", fetchMock);
  openLab();

  fireEvent.change(screen.getByPlaceholderText(/Ask for a drink idea/), {
    target: { value: "something bright with gin and lime" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Pour" }));

  expect(await screen.findByText("Advanced picked a Gimlet.")).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, init] = fetchMock.mock.calls[0]!;
  expect(url).toBe("/api/advanced-assistant");
  const headers = init?.headers as Record<string, string>;
  expect(headers["X-Pour-Plus"]).toBe("1");
  expect(String(init?.body)).toContain("something bright with gin and lime");
});

it("asks for Pour Plus when a free guest asks", () => {
  openLab();

  fireEvent.change(screen.getByPlaceholderText(/Ask for a drink idea/), {
    target: { value: "something bright with gin and lime" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Pour" }));

  expect(screen.getByRole("heading", { name: "Pour Plus" })).toBeTruthy();
  expect(screen.queryByText("Advanced picked a Gimlet.")).toBeNull();
});

it("fills the request from the random button and asks for that drink", async () => {
  localStorage.setItem("pourPlus", "1");
  const answer = {
    kind: "drink" as const,
    message: "Made a sparkling pineapple soda.",
    note: "Serve over crushed ice.",
    plan: {
      name: "Pineapple Fizz",
      pours: [
        {
          id: "pineapple-juice",
          label: "Pineapple juice",
          color: "#F4D35E",
          category: "juices",
          amount: 4,
          known: true,
        },
      ],
      totalOz: 4,
      method: "stir" as const,
      glass: "Highball",
      steps: ["Add the pineapple juice to the glass.", "Top with soda."],
    },
  };
  const fetchMock = vi.fn(async (..._args: Parameters<typeof fetch>) => ({
    ok: true,
    status: 200,
    json: async () => answer,
  }));
  vi.stubGlobal("fetch", fetchMock);
  const random = vi.spyOn(Math, "random").mockReturnValue(0);
  openLab();

  // The random button carries an icon, not words.
  fireEvent.click(screen.getByRole("button", { name: "Random drink" }));

  expect(await screen.findByText("Made a sparkling pineapple soda.")).toBeTruthy();
  const idea = "A tall, fizzy pineapple and lime soda with crushed ice";
  const box = screen.getByPlaceholderText(/Ask for a drink idea/) as HTMLTextAreaElement;
  expect(box.value).toBe(idea);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [, init] = fetchMock.mock.calls[0]!;
  expect(String(init?.body)).toContain(idea);
  random.mockRestore();
});

it("sends a plain request, pours bespoke ingredients into a jug, and supports follow-up tweaks", async () => {
  localStorage.setItem("pourPlus", "1");
  const jugAnswer = {
    kind: "drink" as const,
    message: "Built a big apple-forward jug with a hint of pineapple.",
    note: "Serve chilled over ice.",
    tastingNotes: ["Crisp apple", "Light tropical lift"],
    followUps: ["Add ginger spice"],
    plan: {
      name: "Apple Pineapple Jug",
      pours: [
        {
          id: "apple-juice",
          label: "Apple juice",
          color: "#CFE27D",
          category: "juices",
          amount: 164,
          known: true,
        },
        {
          id: "ai-pineapple-puree",
          label: "Fresh pineapple puree",
          color: "#F4D35E",
          category: "juices",
          amount: 32,
          known: false,
        },
      ],
      totalOz: 196,
      method: "stir" as const,
      glass: "Jug",
      steps: ["Pour apple juice and fresh pineapple puree into a glass jug.", "Stir gently."],
    },
  };

  const fetchMock = vi.fn(async (..._args: Parameters<typeof fetch>) => ({
    ok: true,
    status: 200,
    json: async () => jugAnswer,
  }));
  vi.stubGlobal("fetch", fetchMock);
  openLab();

  fireEvent.change(screen.getByPlaceholderText(/Ask for a drink idea/), {
    target: { value: "big jug of apple juice and light pineapple" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Pour" }));

  // The name is in the answer card and on the glass, so read the card's title.
  expect(await screen.findByText("Apple Pineapple Jug", { selector: ".ai-drink-title" })).toBeTruthy();
  const [, firstInit] = fetchMock.mock.calls[0]!;
  expect(String(firstInit?.body)).toContain("big jug of apple juice and light pineapple");

  // The answer fills the glass itself, so there is no second tap.
  expect(document.querySelector(".custom-fill")?.textContent).toContain("196 / 196 oz capacity");
  expect(document.querySelector(".custom-visual")?.textContent).toContain("Fresh pineapple puree");

  fireEvent.click(screen.getByRole("button", { name: "Add ginger spice" }));
  expect(await screen.findByText("Built a big apple-forward jug with a hint of pineapple.")).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledTimes(2);
  // The tweak is added after the request the person typed, and their words stay.
  const typedTwist = "big jug of apple juice and light pineapple, Add ginger spice";
  expect((screen.getByPlaceholderText(/Ask for a drink idea/) as HTMLTextAreaElement).value).toBe(
    typedTwist,
  );
  const [, secondInit] = fetchMock.mock.calls[1]!;
  const secondPayload = JSON.parse(String(secondInit?.body)) as {
    message?: string;
    currentDrink?: { name: string; glass: string };
    history?: unknown[];
  };
  expect(secondPayload.message).toBe(typedTwist);
  expect(secondPayload.currentDrink?.name).toBe("Apple Pineapple Jug");
  expect(secondPayload.currentDrink?.glass).toBe("Jug");
  expect(secondPayload.history?.length).toBeGreaterThan(0);
});

it("scales a short answer up to fill the glass it names", async () => {
  localStorage.setItem("pourPlus", "1");
  const answer = {
    kind: "drink" as const,
    message: "A light gin tonic.",
    note: "",
    plan: {
      name: "Garden Light Gin Tonic",
      pours: [
        { id: "gin", label: "Gin", color: "#C5E6D0", category: "liquors", amount: 1.5, known: true },
        { id: "elderflower", label: "Elderflower liqueur", color: "#E8D9B8", category: "liqueurs", amount: 0.5, known: true },
        { id: "tonic", label: "Tonic water", color: "#EDEBD2", category: "mixers", amount: 5, known: true },
      ],
      totalOz: 7,
      method: "stir" as const,
      glass: "Highball",
      steps: ["Add the gin and liqueur to the glass.", "Top with tonic."],
    },
  };
  const fetchMock = vi.fn(async (..._args: Parameters<typeof fetch>) => ({
    ok: true,
    status: 200,
    json: async () => answer,
  }));
  vi.stubGlobal("fetch", fetchMock);
  openLab();

  fireEvent.change(screen.getByPlaceholderText(/Ask for a drink idea/), {
    target: { value: "a light gin tonic" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Pour" }));

  expect(await screen.findByText("A light gin tonic.")).toBeTruthy();
  // A highball holds 12 oz, so the 7 oz plan is scaled to fill it.
  expect(document.querySelector(".custom-fill")?.textContent).toContain("12 / 12 oz capacity");
  expect(document.querySelector(".ai-drink-meta")?.textContent).toContain("12 oz");
  expect(document.querySelector(".ai-ingredient-grid")?.textContent).toContain("Gin");

  // A glass change updates the card as well: same glass, same amounts.
  // The Tall glass sits between the Highball and the Cocktail glass.
  fireEvent.click(screen.getByRole("button", { name: "Next glass" }));
  fireEvent.click(screen.getByRole("button", { name: "Next glass" }));
  expect(document.querySelector(".custom-glass-name")?.textContent).toContain("Cocktail glass");
  expect(document.querySelector(".ai-drink-meta")?.textContent).toContain("Cocktail glass");
  expect(document.querySelector(".ai-drink-meta")?.textContent).toContain("3.5 oz");
  expect(document.querySelector(".custom-fill")?.textContent).toContain("3.5 / 3.5 oz capacity");
});

it("saves an AI drink to a built-in category and removes it from its page", async () => {
  localStorage.setItem("pourPlus", "1");
  const answer = {
    kind: "drink" as const,
    message: "A silky, tropical mocktail.",
    note: "Serve cold.",
    plan: {
      name: "Coconut Velvet",
      pours: [
        { id: "coconut-water", label: "Coconut water", color: "#EDEBD2", category: "juices", amount: 4, known: true },
        { id: "coconut-cream", label: "Coconut cream", color: "#F3E3C3", category: "mixers", amount: 1, known: true },
        { id: "vanilla-syrup", label: "Vanilla syrup", color: "#E8D9B8", category: "sweeteners", amount: 0.5, known: true },
      ],
      totalOz: 5.5,
      method: "shake" as const,
      glass: "Coupe glass",
      steps: ["Shake the coconut water, cream and vanilla with ice.", "Strain into the coupe."],
    },
  };
  const fetchMock = vi.fn(async (..._args: Parameters<typeof fetch>) => ({
    ok: true,
    status: 200,
    json: async () => answer,
  }));
  vi.stubGlobal("fetch", fetchMock);
  openLab();

  fireEvent.change(screen.getByPlaceholderText(/Ask for a drink idea/), {
    target: { value: "a creamy coconut mocktail in a coupe" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Pour" }));

  const picker = await screen.findByRole("combobox", { name: "Save to a category" });
  // The picker offers the categories that come with Pour, and the save stays off until you choose one.
  fireEvent.click(picker);
  expect(screen.getByRole("option", { name: "Sodas" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(true);
  fireEvent.click(screen.getByRole("option", { name: "Sodas" }));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByText("Saved to Sodas")).toBeTruthy();

  // The drink is stored on this device under its AI name, on the shelf you chose.
  const stored = JSON.parse(localStorage.getItem("pourPersonalMade") ?? "[]") as Array<{ name: string; categoryId?: string }>;
  expect(stored[0]?.name).toBe("Coconut Velvet");
  expect(stored[0]?.categoryId).toBe("sodas");

  // It shows in Sodas, even though its ingredients read as a creamy mocktail.
  fireEvent.click(
    within(document.querySelector(".side") as HTMLElement).getByRole("button", { name: "All drinks" }),
  );
  const categories = screen.getByRole("group", { name: "Drink categories" });
  fireEvent.click(within(categories).getByRole("button", { name: "Sodas" }));
  const row = [...document.querySelectorAll(".all-drink-entry")].find((entry) =>
    entry.textContent?.includes("Coconut Velvet"),
  );
  expect(row).toBeTruthy();
  // The 10 Sodas stay on top, then a line, then the saved drink on its own row.
  const entries = [...document.querySelectorAll(".all-drink-entry")];
  expect(entries).toHaveLength(11);
  expect(entries[entries.length - 1]).toBe(row);
  const listChildren = [...(document.querySelector(".all-drink-recipes") as HTMLElement).children];
  expect(listChildren[listChildren.length - 2]?.classList.contains("all-drink-split")).toBe(true);
  expect(
    within(row as HTMLElement).getByRole("button", { name: "Remove Coconut Velvet from your drinks" }),
  ).toBeTruthy();

  // The saved row opens the drink, not an empty playground.
  fireEvent.click(within(row as HTMLElement).getByRole("button", { name: /^Coconut Velvet/ }));
  expect(screen.getByRole("heading", { name: "Coconut Velvet" })).toBeTruthy();

  // Its own page can remove it, and the shelf shows again without it.
  fireEvent.click(screen.getByRole("button", { name: "Remove Coconut Velvet from your drinks" }));
  expect(screen.queryByRole("heading", { name: "Coconut Velvet" })).toBeNull();
  expect(JSON.parse(localStorage.getItem("pourPersonalMade") ?? "[]")).toHaveLength(0);
  expect(screen.getByRole("group", { name: "Drink categories" })).toBeTruthy();
});

it("saves an AI drink to one of your own categories", async () => {
  localStorage.setItem("pourPlus", "1");
  localStorage.setItem(
    "pourCategories",
    JSON.stringify([{ id: "cat-night", label: "Nightcaps", members: [] }]),
  );
  const answer = {
    kind: "drink" as const,
    message: "A warm cocoa nightcap.",
    note: "Serve warm.",
    plan: {
      name: "Midnight Cocoa",
      pours: [
        { id: "cocoa", label: "Cocoa", color: "#7B5337", category: "mixers", amount: 4, known: true },
      ],
      totalOz: 4,
      method: "stir" as const,
      glass: "Mug",
      steps: ["Warm the cocoa.", "Pour into the mug."],
    },
  };
  const fetchMock = vi.fn(async (..._args: Parameters<typeof fetch>) => ({
    ok: true,
    status: 200,
    json: async () => answer,
  }));
  vi.stubGlobal("fetch", fetchMock);
  openLab();

  fireEvent.change(screen.getByPlaceholderText(/Ask for a drink idea/), {
    target: { value: "a warm cocoa nightcap" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Pour" }));

  const picker = await screen.findByRole("combobox", { name: "Save to a category" });
  fireEvent.click(picker);
  expect(screen.getByRole("group", { name: "Your categories" })).toBeTruthy();
  fireEvent.click(screen.getByRole("option", { name: "Nightcaps" }));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByText("Saved to Nightcaps")).toBeTruthy();

  const stored = JSON.parse(localStorage.getItem("pourPersonalMade") ?? "[]") as Array<{
    id: string;
    categoryId?: string;
  }>;
  expect(stored[0]?.categoryId).toBe("cat-night");
  const categoriesStored = JSON.parse(localStorage.getItem("pourCategories") ?? "[]") as Array<{
    id: string;
    members: string[];
  }>;
  expect(categoriesStored[0]?.members).toEqual([`custom-${stored[0]?.id}`]);

  // The drink sits in the category you made.
  fireEvent.click(
    within(document.querySelector(".side") as HTMLElement).getByRole("button", { name: "All drinks" }),
  );
  const categories = screen.getByRole("group", { name: "Drink categories" });
  fireEvent.click(within(categories).getByRole("button", { name: "Nightcaps" }));
  expect(
    [...document.querySelectorAll(".all-drink-entry")].some((entry) =>
      entry.textContent?.includes("Midnight Cocoa"),
    ),
  ).toBe(true);
});

it("fills the glass from an answer and empties it with one button", async () => {
  localStorage.setItem("pourPlus", "1");
  const answer = {
    kind: "drink" as const,
    message: "Fresh Pour answer.",
    note: "",
    plan: {
      name: "Fresh Fizz",
      pours: [
        {
          id: "gin",
          label: "Gin",
          color: "#C5E6D0",
          category: "liquors",
          amount: 2,
          known: true,
        },
      ],
      totalOz: 2,
      method: "stir" as const,
      glass: "Cocktail glass",
      steps: ["Stir the gin with ice.", "Strain into the glass."],
    },
  };
  const fetchMock = vi.fn(async (..._args: Parameters<typeof fetch>) => ({
    ok: true,
    status: 200,
    json: async () => answer,
  }));
  vi.stubGlobal("fetch", fetchMock);
  openLab();

  const input = screen.getByPlaceholderText(/Ask for a drink idea/) as HTMLTextAreaElement;
  const nameField = screen.getByLabelText("Name your drink") as HTMLInputElement;
  // Nothing to empty until the assistant fills the glass.
  expect(screen.queryByRole("button", { name: "Empty glass" })).toBeNull();

  fireEvent.change(input, { target: { value: "a cold gin drink" } });
  fireEvent.click(screen.getByRole("button", { name: "Pour" }));
  expect(await screen.findByText("Fresh Pour answer.")).toBeTruthy();
  // The answer fills the glass by itself: no "Pour this drink" button.
  expect(screen.queryByRole("button", { name: "Pour this drink" })).toBeNull();
  // The answer fills its whole glass, so 2 oz of gin in a cocktail glass becomes 3.5 oz.
  expect(document.querySelector(".custom-fill")?.textContent).toContain("3.5 / 3.5 oz capacity");
  expect(nameField.value).toBe("Fresh Fizz");

  fireEvent.click(screen.getByRole("button", { name: "Empty glass" }));
  expect(document.querySelector(".custom-fill")?.textContent).toMatch(/^0 \/ /);
  expect(nameField.value).toBe("");
  // The glass is empty, so the button goes away.
  expect(screen.queryByRole("button", { name: "Empty glass" })).toBeNull();
  // A clean start: the typed request and the answer both go.
  expect(input.value).toBe("");
  expect(screen.queryByText("Fresh Pour answer.")).toBeNull();
  expect(document.querySelector(".custom-assistant-reply")).toBeNull();
  expect(document.activeElement).not.toBe(input);

  // A short undo puts the drink and the request back.
  fireEvent.click(screen.getByRole("button", { name: "Undo" }));
  expect(input.value).toBe("a cold gin drink");
  expect(screen.getByText("Fresh Pour answer.")).toBeTruthy();
  expect(document.querySelector(".custom-fill")?.textContent).toContain("3.5 / 3.5 oz capacity");
  expect(nameField.value).toBe("Fresh Fizz");
  expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  expect(screen.getByRole("button", { name: "Empty glass" })).toBeTruthy();
});

