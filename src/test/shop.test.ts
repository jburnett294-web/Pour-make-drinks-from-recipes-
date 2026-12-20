import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_BARTENDER_LOOK } from "@/lib/bartender";
import {
  DEFAULT_LOOK,
  findShopItem,
  GLASS_SKINS,
  glassSkinById,
  GLASS_SKIN_KEY,
  loadGlassSkin,
  loadProfileBio,
  loadProfileTheme,
  ownsLookItem,
  ownsShopItem,
  PROFILE_BIO_KEY,
  PROFILE_BIO_MAX,
  PROFILE_THEMES,
  PROFILE_THEME_KEY,
  profileThemeById,
  sanitizeProfileLook,
  saveGlassSkin,
  saveProfileBio,
  saveProfileTheme,
  SHOP_ITEMS,
  shopItemId,
  findShopItem as findItem,
} from "@/lib/shop";

beforeEach(() => {
  window.localStorage.clear();
});

describe("Community shop catalog", () => {
  it("keeps every price and product ID in sync with the Pour Worker", () => {
    const source = readFileSync("app-site/worker.js", "utf8");
    const prices = [...source.matchAll(/"(shop:[a-z]+:[a-z0-9-]+)":\s*(\d+),/g)];
    const catalog = Object.fromEntries(SHOP_ITEMS.map(({ id, price }) => [id, price]));
    expect(Object.keys(catalog)).toHaveLength(SHOP_ITEMS.length);
    expect(Object.fromEntries(prices.map(([, id, amount]) => [id, Number(amount)]))).toEqual(catalog);
  });

  it("lists glass skins, profile icons, themes, flair and clothing with points prices", () => {
    const kinds = new Set(SHOP_ITEMS.map((item) => item.kind));
    expect(kinds).toEqual(new Set(["skin", "icon", "theme", "flair", "outfit"]));
    expect(SHOP_ITEMS.length).toBeGreaterThanOrEqual(15);
    for (const item of SHOP_ITEMS) {
      expect(item.id).toBe(shopItemId(item.kind, item.refId));
      expect(item.price).toBeGreaterThan(0);
      expect(findShopItem(item.id)?.name).toBe(item.name);
    }
    expect(findShopItem("shop:skin:classic")).toBeNull();
    expect(findShopItem("not-a-shop-item")).toBeNull();
  });

  it("gives the free classic look and keeps a valid saved look", () => {
    expect(GLASS_SKINS[0]?.id).toBe("classic");
    expect(GLASS_SKINS[0]?.price).toBe(0);
    expect(PROFILE_THEMES[0]?.id).toBe("classic");
    expect(PROFILE_THEMES[0]?.price).toBe(0);
    expect(glassSkinById("gilded").name).toBe("Gilded Rim");
    expect(profileThemeById("midnight").name).toBe("Midnight Neon");

    expect(
      sanitizeProfileLook({
        icon: "crown",
        theme: "midnight",
        glassSkin: "neon",
        bio: "  Late-night   pours  ",
      }),
    ).toEqual({
      icon: "crown",
      theme: "midnight",
      glassSkin: "neon",
      bio: "Late-night pours",
      bartender: DEFAULT_BARTENDER_LOOK,
    });

    const fallback = sanitizeProfileLook({
      icon: "not-real",
      theme: "not-real",
      glassSkin: "not-real",
      bio: "x".repeat(PROFILE_BIO_MAX + 20),
    });
    expect(fallback.icon).toBe(DEFAULT_LOOK.icon);
    expect(fallback.theme).toBe("classic");
    expect(fallback.glassSkin).toBe("classic");
    expect(fallback.bio).toHaveLength(PROFILE_BIO_MAX);
  });

  it("knows which look items the wallet owns", () => {
    const bought = ["shop:skin:gilded", "shop:icon:crown", "shop:flair:halo", "shop:outfit:hoodie"];
    expect(ownsShopItem(bought, "shop:skin:gilded")).toBe(true);
    expect(ownsShopItem(bought, "shop:skin:neon")).toBe(false);
    expect(ownsLookItem(bought, "skin", "gilded")).toBe(true);
    expect(ownsLookItem(bought, "icon", "crown")).toBe(true);
    expect(ownsLookItem(bought, "icon", "ace")).toBe(false);
    expect(ownsLookItem(bought, "flair", "halo")).toBe(true);
    expect(ownsLookItem(bought, "flair", "crown")).toBe(false);
    expect(ownsLookItem(bought, "outfit", "hoodie")).toBe(true);
    expect(ownsLookItem(bought, "outfit", "denim")).toBe(false);
    expect(ownsLookItem([], "theme", "classic")).toBe(false);
    expect(findItem("shop:theme:midnight")?.refId).toBe("midnight");
  });
});

describe("saved profile look", () => {
  it("saves and loads the theme, glass skin and bio", () => {
    expect(loadProfileTheme()).toBe("classic");
    expect(loadGlassSkin()).toBe("classic");
    expect(loadProfileBio()).toBe("");

    saveProfileTheme("sunset");
    saveGlassSkin("tiki");
    saveProfileBio("  My home bar  ");

    expect(window.localStorage.getItem(PROFILE_THEME_KEY)).toBe("sunset");
    expect(window.localStorage.getItem(GLASS_SKIN_KEY)).toBe("tiki");
    expect(window.localStorage.getItem(PROFILE_BIO_KEY)).toBe("My home bar");
    expect(loadProfileTheme()).toBe("sunset");
    expect(loadGlassSkin()).toBe("tiki");
    expect(loadProfileBio()).toBe("My home bar");
  });

  it("ignores a saved value the shop does not know", () => {
    window.localStorage.setItem(PROFILE_THEME_KEY, "bogus");
    window.localStorage.setItem(GLASS_SKIN_KEY, "bogus");
    expect(loadProfileTheme()).toBe("classic");
    expect(loadGlassSkin()).toBe("classic");
  });
});
