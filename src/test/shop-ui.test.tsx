import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it } from "vitest";

import { PourApp } from "@/components/pour/PourApp";
import { seedCommunity } from "./community-fixture";

beforeEach(() => {
  seedCommunity();
  window.localStorage.setItem("pourPlus", "1");
});

afterEach(() => {
  window.localStorage.clear();
});

const renderApp = () =>
  render(
    <PourApp drinkId="" filter="all" onPick={() => {}} onHome={() => {}} onFilter={() => {}} />,
  );

const openCommunity = async () => {
  fireEvent.click(screen.getAllByRole("button", { name: /^Community$/ })[0]!);
  await screen.findByRole("heading", { name: "Community recipes" });
};

const CATEGORY_GROUPS: Record<string, string> = {
  presentation: "Face",
  face: "Face",
  "skin-color": "Face",
  "backdrop-color": "Face",
  hair: "Hair",
  "hair-color": "Hair",
  "facial-hair": "Hair",
  eyes: "Eyes",
  "eye-color": "Eyes",
  expression: "Face",
  glasses: "Eyes",
  clothing: "Outfit",
  flair: "Outfit",
};

const openCategory = (id: string) => {
  fireEvent.click(screen.getByRole("tab", { name: CATEGORY_GROUPS[id] ?? id }));
};

it("keeps the profile button on every main menu, including Pour Together", () => {
  renderApp();
  expect(screen.getByRole("button", { name: "Open your profile" })).toBeTruthy();
  fireEvent.click(screen.getAllByRole("button", { name: "Pour Together" })[0]!);
  expect(screen.getByRole("button", { name: "Open your profile" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));
  expect(screen.getByRole("region", { name: "Guest" })).toBeTruthy();
});

it("shows the custom bartender with no glass pictures before any purchase", () => {
  renderApp();
  fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));
  const page = screen.getByRole("region", { name: "Guest" });
  expect(
    within(page).getByRole("button", {
      name: "Use your bartender as your profile picture",
    }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(page.querySelectorAll(".profile-pic-option")).toHaveLength(0);
  expect(within(page).getByRole("heading", { name: "More profile pictures" })).toBeTruthy();
  expect(
    within(page).getByRole("button", {
      name: "Get more profile pictures in the shop",
    }),
  ).toBeTruthy();
  expect(page.textContent).not.toMatch(
    /Martini glass|Cocktail shaker|Wine glass|Beer mug|Female bartender|Male bartender/,
  );
});

it("groups Community into sections and opens the shop and Friends shelves", async () => {
  renderApp();
  await openCommunity();

  expect(screen.getByRole("tab", { name: "Recipes" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("tab", { name: "Bartender" })).toBeTruthy();
  expect(screen.getByRole("tab", { name: "Shop" })).toBeTruthy();
  expect(screen.getByRole("tab", { name: "Friends" })).toBeTruthy();
  expect(screen.queryByRole("tab", { name: "Wardrobe" })).toBeNull();
  expect(screen.queryByRole("tab", { name: "Glass skins" })).toBeNull();

  fireEvent.click(screen.getByRole("tab", { name: "Shop" }));
  expect(screen.getByRole("tab", { name: "Glass skins" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("tab", { name: "Profile icons" })).toBeTruthy();
  expect(screen.getByRole("tab", { name: "Profile themes" })).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Glass skins" })).toBeTruthy();
  expect(document.querySelector('[data-item="shop:skin:gilded"]')).toBeTruthy();

  fireEvent.click(screen.getByRole("tab", { name: "Profile icons" }));
  expect(document.querySelector('[data-item="shop:icon:crown"]')).toBeTruthy();

  fireEvent.click(screen.getByRole("tab", { name: "Profile themes" }));
  expect(document.querySelector('[data-item="shop:theme:midnight"]')).toBeTruthy();

  fireEvent.click(screen.getByRole("tab", { name: "Friends" }));
  expect(screen.getByRole("heading", { name: "Friends" })).toBeTruthy();
  expect(screen.getByRole("tab", { name: "Friends" })).toHaveAttribute("aria-selected", "true");
  const card = document.querySelector(".people-card") as HTMLElement;
  expect(card).toBeTruthy();
  const handle = card.getAttribute("data-handle")!;
  expect(handle.startsWith("@")).toBe(true);
  expect(within(card).getByText(handle)).toBeTruthy();
});

it("buys a glass skin with guest points and puts it on every glass", async () => {
  window.localStorage.setItem("pourPoints", "200");
  renderApp();
  await openCommunity();
  fireEvent.click(screen.getByRole("tab", { name: "Shop" }));
  fireEvent.click(screen.getByRole("tab", { name: "Glass skins" }));

  const card = document.querySelector('[data-item="shop:skin:gilded"]') as HTMLElement;
  fireEvent.click(within(card).getByRole("button", { name: "Buy Gilded Rim for 120 points" }));
  const dialog = screen.getByRole("dialog", { name: "Gilded Rim" });
  fireEvent.click(within(dialog).getByRole("button", { name: "Buy for 120 points" }));

  expect(within(dialog).getByText("Added to your collection!")).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: "Keep browsing" }));

  expect(document.querySelector(".pour")?.getAttribute("data-glass-skin")).toBe("gilded");
  expect(window.localStorage.getItem("pourGlassSkin")).toBe("gilded");
  expect(window.localStorage.getItem("pourPoints")).toBe("80");
  expect(window.localStorage.getItem("pourBought")).toContain("shop:skin:gilded");
  const ownedCard = document.querySelector('[data-item="shop:skin:gilded"]') as HTMLElement;
  expect(within(ownedCard).getByRole("button", { name: "Gilded Rim is equipped" })).toBeTruthy();
});

it("adds a guest friend and opens their themed public profile", async () => {
  renderApp();
  await openCommunity();
  fireEvent.click(screen.getByRole("tab", { name: "Friends" }));

  const card = document.querySelector(".people-card") as HTMLElement;
  const handle = card.getAttribute("data-handle")!;
  const add = within(card).getByRole("button", {
    name: `Add ${handle} as a friend`,
  });
  fireEvent.click(add);
  expect(within(card).getByRole("button", { name: `Remove ${handle} from friends` })).toBeTruthy();
  expect(window.localStorage.getItem("pourGuestFriends")).toContain(handle);

  fireEvent.click(within(card).getByRole("button", { name: `View ${handle} profile` }));
  const dialog = screen.getByRole("dialog", { name: handle });
  expect(within(dialog).getByText("Community maker")).toBeTruthy();
  expect(within(dialog).getByRole("heading", { name: "Their drinks" })).toBeTruthy();
  expect(dialog.querySelector("[data-profile-theme]")).toBeTruthy();
  expect(dialog.querySelector("[data-profile-skin]")).toBeTruthy();
  expect(within(dialog).getByRole("button", { name: "Close maker profile" })).toHaveFocus();
});

it("buys and wears a profile theme from your profile, with a bio", async () => {
  window.localStorage.setItem("pourPoints", "300");
  renderApp();
  fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));
  const page = screen.getByRole("region", { name: "Guest" });
  expect(page.getAttribute("data-profile-theme")).toBe("classic");

  fireEvent.click(
    within(page).getByRole("button", {
      name: "Golden Hour theme, 120 points in the shop",
    }),
  );
  const dialog = screen.getByRole("dialog", { name: "Golden Hour" });
  fireEvent.click(within(dialog).getByRole("button", { name: "Buy for 120 points" }));
  expect(within(dialog).getByText("Added to your collection!")).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: "Keep browsing" }));

  const updatedPage = screen.getByRole("region", { name: "Guest" });
  expect(updatedPage.getAttribute("data-profile-theme")).toBe("sunset");
  expect(window.localStorage.getItem("pourProfileTheme")).toBe("sunset");
  fireEvent.change(within(updatedPage).getByLabelText("Profile bio"), {
    target: { value: "Home bar nights" },
  });
  expect(window.localStorage.getItem("pourProfileBio")).toBe("Home bar nights");
});

it("creates a custom bartender in Community and saves it on the profile", async () => {
  window.localStorage.setItem(
    "pourBartenderLook",
    JSON.stringify({ presentation: "male", hair: "short", outfit: "tuxedo" }),
  );
  renderApp();
  await openCommunity();
  fireEvent.click(screen.getByRole("tab", { name: "Bartender" }));
  expect(screen.getByRole("heading", { name: "Character Studio" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Bartender: Male" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  openCategory("clothing");
  expect(screen.getByRole("button", { name: "Clothing: Standard Tuxedo" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  openCategory("facial-hair");
  fireEvent.click(screen.getByRole("button", { name: "Facial hair: Full beard" }));
  openCategory("presentation");
  fireEvent.click(screen.getByRole("button", { name: "Bartender: Female" }));
  openCategory("clothing");
  expect(screen.getByRole("button", { name: "Clothing: Vest Uniform" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  openCategory("backdrop-color");
  fireEvent.change(screen.getByRole("slider", { name: "Backdrop color" }), {
    target: { value: "80" },
  });
  openCategory("skin-color");
  fireEvent.change(screen.getByRole("slider", { name: "Skin color" }), {
    target: { value: "84" },
  });
  openCategory("face");
  fireEvent.click(screen.getByRole("button", { name: "Face: Heart" }));
  openCategory("hair");
  fireEvent.click(screen.getByRole("button", { name: "Hair: Long Waves" }));
  openCategory("hair-color");
  fireEvent.change(screen.getByRole("slider", { name: "Hair color" }), {
    target: { value: "84" },
  });
  openCategory("eyes");
  fireEvent.click(screen.getByRole("button", { name: "Eyes: Sparkle" }));
  openCategory("eye-color");
  fireEvent.change(screen.getByRole("slider", { name: "Eye color" }), {
    target: { value: "40" },
  });
  openCategory("expression");
  fireEvent.click(screen.getByRole("button", { name: "Expression: Grin" }));
  openCategory("glasses");
  fireEvent.click(screen.getByRole("button", { name: "Glasses: Cat-eye frames" }));
  openCategory("facial-hair");
  expect(screen.queryByRole("button", { name: /^Facial hair:/ })).toBeNull();

  expect(screen.getByRole("status").textContent).toContain("Unsaved changes");
  const saveButton = screen.getByRole("button", { name: "Save bartender" });
  expect(saveButton).toHaveProperty("disabled", false);
  expect(
    document.querySelector(".profile-button .ba-badge")?.getAttribute("data-bartender-hair"),
  ).toBe("classic-sweep");
  fireEvent.click(saveButton);
  expect(screen.getByRole("status").textContent).toContain("Saved! Your new bartender");
  expect(screen.getByRole("button", { name: "Save bartender" })).toHaveProperty("disabled", true);

  const saved = JSON.parse(window.localStorage.getItem("pourBartenderLook") || "{}");
  expect(saved).toMatchObject({
    presentation: "female",
    face: "heart",
    backdropTone: 80,
    skinTone: 84,
    hair: "long-waves",
    hairTone: 84,
    eyes: "sparkle",
    eyeTone: 40,
    expression: "grin",
    glasses: "cateye",
    facialHair: "none",
    outfit: "vest",
  });
  const buttonAvatar = document.querySelector(".profile-button .ba-badge");
  expect(buttonAvatar?.getAttribute("data-bartender-face")).toBe("heart");
  expect(buttonAvatar?.getAttribute("data-bartender-skin-tone")).toBe("84");
  expect(buttonAvatar?.getAttribute("data-bartender-hair")).toBe("long-waves");
  expect(buttonAvatar?.getAttribute("data-bartender-eyes")).toBe("sparkle");
  expect(buttonAvatar?.getAttribute("data-bartender-expression")).toBe("grin");
  expect(buttonAvatar?.getAttribute("data-bartender-backdrop-tone")).toBe("80");

  fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));
  const page = screen.getByRole("region", { name: "Guest" });
  const profileAvatar = page.querySelector(".profile-bartender-use .ba-badge");
  expect(profileAvatar?.getAttribute("data-bartender-face")).toBe("heart");
  expect(profileAvatar?.getAttribute("data-bartender-skin-tone")).toBe("84");
  expect(profileAvatar?.getAttribute("data-bartender-outfit")).toBe("vest");
  expect(profileAvatar?.getAttribute("data-bartender-backdrop-tone")).toBe("80");
  expect(profileAvatar?.getAttribute("data-bartender-expression")).toBe("grin");
  expect(profileAvatar?.getAttribute("data-bartender-glasses")).toBe("cateye");
  expect(within(page).getByText("Vest Uniform", { selector: "strong" })).toBeTruthy();
  expect(within(page).getByText("No flair", { selector: "strong" })).toBeTruthy();
});

it("opens the wardrobe shop from a locked outfit and buys a hoodie", async () => {
  window.localStorage.setItem("pourPoints", "200");
  renderApp();
  await openCommunity();
  fireEvent.click(screen.getByRole("tab", { name: "Bartender" }));
  openCategory("clothing");

  fireEvent.click(
    screen.getByRole("button", {
      name: "Clothing: Denim Jacket, 100 points in the shop",
    }),
  );
  expect(screen.getByRole("heading", { name: "Bartender wardrobe" })).toBeTruthy();
  expect(screen.getByRole("tab", { name: "Wardrobe" })).toHaveAttribute("aria-selected", "true");

  const card = document.querySelector('[data-item="shop:outfit:hoodie"]') as HTMLElement;
  expect(card).toBeTruthy();
  expect(document.querySelector('[data-item="shop:outfit:tuxedo"]')).toBeNull();
  expect(document.querySelector('[data-item="shop:outfit:vest"]')).toBeNull();
  fireEvent.click(within(card).getByRole("button", { name: "Buy Cozy Hoodie for 80 points" }));
  const dialog = screen.getByRole("dialog", { name: "Cozy Hoodie" });
  expect(within(dialog).getByText("Bartender clothing")).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: "Buy for 80 points" }));
  expect(within(dialog).getByText("Added to your collection!")).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: "Keep browsing" }));

  expect(window.localStorage.getItem("pourPoints")).toBe("120");
  expect(window.localStorage.getItem("pourBought")).toContain("shop:outfit:hoodie");
  expect(JSON.parse(window.localStorage.getItem("pourBartenderLook") || "{}").outfit).toBe(
    "hoodie",
  );
  const ownedCard = document.querySelector('[data-item="shop:outfit:hoodie"]') as HTMLElement;
  expect(within(ownedCard).getByRole("button", { name: "Cozy Hoodie is equipped" })).toBeTruthy();
  expect(
    document.querySelector(".profile-button .ba-badge")?.getAttribute("data-bartender-outfit"),
  ).toBe("hoodie");
});

it("buys flair and wears it on the bartender and profile", async () => {
  window.localStorage.setItem("pourPoints", "200");
  renderApp();
  await openCommunity();
  fireEvent.click(screen.getByRole("tab", { name: "Bartender" }));
  fireEvent.click(screen.getByRole("tab", { name: "Flair" }));

  const card = document.querySelector('[data-item="shop:flair:crown"]') as HTMLElement;
  expect(card).toBeTruthy();
  fireEvent.click(within(card).getByRole("button", { name: "Buy Gold Crown for 80 points" }));
  const dialog = screen.getByRole("dialog", { name: "Gold Crown" });
  expect(within(dialog).getByText("Bartender flair")).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: "Buy for 80 points" }));
  expect(within(dialog).getByText("Added to your collection!")).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: "Keep browsing" }));

  expect(window.localStorage.getItem("pourPoints")).toBe("120");
  expect(window.localStorage.getItem("pourBought")).toContain("shop:flair:crown");
  expect(JSON.parse(window.localStorage.getItem("pourBartenderLook") || "{}").flair).toBe("crown");
  const ownedCard = document.querySelector('[data-item="shop:flair:crown"]') as HTMLElement;
  expect(within(ownedCard).getByRole("button", { name: "Gold Crown is equipped" })).toBeTruthy();
  expect(document.querySelector(".profile-button")?.getAttribute("data-flair")).toBe("crown");
  expect(
    document.querySelector(".profile-button .ba-badge")?.getAttribute("data-bartender-flair"),
  ).toBe("crown");

  fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));
  const page = screen.getByRole("region", { name: "Guest" });
  expect(page.getAttribute("data-flair")).toBe("crown");
  expect(within(page).getByText("Gold Crown")).toBeTruthy();

  fireEvent.click(within(page).getByRole("button", { name: "Customise bartender" }));
  expect(screen.getByRole("heading", { name: "Character Studio" })).toBeTruthy();
  openCategory("flair");
  expect(screen.getByRole("button", { name: "Flair: Gold Crown" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

it("previews each glass, filters by budget and keeps purchases on the right shelf", async () => {
  window.localStorage.setItem("pourPoints", "100");
  renderApp();
  await openCommunity();
  fireEvent.click(screen.getByRole("tab", { name: "Shop" }));
  const market = within(document.querySelector(".pour-market") as HTMLElement);
  const button = (name: string) => market.getByRole("button", { name });
  fireEvent.click(button("Can afford"));
  expect(market.queryByRole("button", { name: /Buy Moonlit Fizz/ })).toBeNull();
  fireEvent.click(button("Buy Lucky Cat for 60 points"));
  const dialog = screen.getByRole("dialog", { name: "Lucky Cat" });
  const preview = dialog.querySelector("[data-shape]");
  expect(preview).toHaveAttribute("data-shape", "rocks");
  fireEvent.click(within(dialog).getByLabelText("Next glass preview"));
  expect(preview).toHaveAttribute("data-shape", "highball");
  expect(window.localStorage.getItem("pourPoints")).toBe("100");
  expect(window.localStorage.getItem("pourGlassSkin")).toBeNull();
  fireEvent.click(within(dialog).getByRole("button", { name: "Buy for 60 points" }));
  fireEvent.click(within(dialog).getByRole("button", { name: "Keep browsing" }));
  fireEvent.click(button("Owned"));
  expect(button("Lucky Cat is equipped")).toBeDisabled();
  expect(window.localStorage.getItem("pourPoints")).toBe("40");
  fireEvent.click(button("All"));
  fireEvent.click(button("Buy Moonlit Fizz for 180 points"));
  expect(screen.getByRole("alert")).toHaveTextContent("140 more points");
  fireEvent.click(screen.getByRole("button", { name: "Keep browsing" }));
  expect(window.localStorage.getItem("pourPoints")).toBe("40");
  fireEvent.click(screen.getByRole("button", { name: "Pour Creation" }));
  expect(document.querySelector('.custom-glass-svg [data-glass-art="lucky"]')).toBeTruthy();
});

it("wears new flair and an illustrated scene together and re-equips owned art for free", async () => {
  window.localStorage.setItem("pourPoints", "300");
  renderApp();
  await openCommunity();
  const tab = (name: string) => fireEvent.click(screen.getByRole("tab", { name }));
  const buy = (name: string, price: number) => {
    fireEvent.click(screen.getByRole("button", { name: `Buy ${name} for ${price} points` }));
    const card = within(screen.getByRole("dialog", { name }));
    fireEvent.click(card.getByRole("button", { name: `Buy for ${price} points` }));
    fireEvent.click(card.getByRole("button", { name: "Keep browsing" }));
  };
  tab("Shop");
  tab("Bartender flair");
  buy("Kitty Beats", 120);
  expect(document.querySelector('.profile-button [data-shop-flair="headset"]')).toBeTruthy();
  tab("Profile themes");
  buy("Palm Paradise", 80);
  buy("Cherry Blossom", 60);
  fireEvent.click(screen.getByRole("button", { name: "Equip Palm Paradise" }));
  expect(window.localStorage.getItem("pourPoints")).toBe("40");
  expect(window.localStorage.getItem("pourProfileTheme")).toBe("island");
  fireEvent.click(screen.getByRole("button", { name: "Open your profile" }));
  expect(document.querySelector('.profile-head [data-scene="island"]')).toBeTruthy();
  expect(document.querySelector('.profile-head [data-shop-flair="headset"]')).toBeTruthy();
});
