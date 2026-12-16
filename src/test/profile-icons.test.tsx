import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import {
  FREE_PROFILE_ICONS,
  isProfileIconId,
  loadProfileIcon,
  PROFILE_ICON_KEY,
  PROFILE_ICONS,
  ProfileIcon,
} from "@/components/pour/ProfileIcons";
import { SHOP_ITEMS } from "@/lib/shop";

beforeEach(() => {
  window.localStorage.clear();
});

describe("profile pictures", () => {
  it("removes the free drink glass pictures and keeps only the shop badge pictures", () => {
    expect(FREE_PROFILE_ICONS).toHaveLength(0);
    expect(PROFILE_ICONS).toHaveLength(6);
    expect(PROFILE_ICONS.every((icon) => icon.price > 0)).toBe(true);
    expect(new Set(PROFILE_ICONS.map((icon) => icon.id)).size).toBe(PROFILE_ICONS.length);
    expect(PROFILE_ICONS.some((icon) => icon.id === "bartender")).toBe(false);
    for (const oldId of ["landlady", "black-woman", "middle-eastern-man", "european-woman", "martini", "shaker", "wine", "mug"]) {
      expect(PROFILE_ICONS.some((icon) => icon.id === oldId)).toBe(false);
      expect(isProfileIconId(oldId)).toBe(false);
    }

    const shopIcons = SHOP_ITEMS.filter((item) => item.kind === "icon");
    expect(shopIcons).toHaveLength(PROFILE_ICONS.length);
    for (const icon of PROFILE_ICONS) {
      const shopItem = shopIcons.find((item) => item.refId === icon.id);
      expect(shopItem?.price).toBe(icon.price);
    }

    for (const icon of PROFILE_ICONS) {
      const { container, unmount } = render(<ProfileIcon id={icon.id} />);
      const shapes = container.querySelectorAll(".pf-badge path, .pf-badge circle, .pf-badge rect");
      expect(shapes.length).toBeGreaterThan(2);
      unmount();
    }
  });

  it("uses the custom bartender as the default picture and ignores removed pictures", () => {
    expect(isProfileIconId("bartender")).toBe(true);
    expect(loadProfileIcon()).toBe("bartender");

    for (const oldId of ["landlady", "martini", "wine", "mug"]) {
      window.localStorage.setItem(PROFILE_ICON_KEY, oldId);
      expect(loadProfileIcon()).toBe("bartender");
    }

    window.localStorage.setItem(PROFILE_ICON_KEY, "crown");
    expect(loadProfileIcon()).toBe("crown");
  });
});
