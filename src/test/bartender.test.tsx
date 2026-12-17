import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BartenderAvatar } from "@/components/pour/BartenderAvatar";
import { BartenderCreator } from "@/components/pour/BartenderCreator";
import {
  BACKDROP_GRADIENT,
  BARTENDER_EXPRESSIONS,
  BARTENDER_EYE_STYLES,
  BARTENDER_FACES,
  BARTENDER_FACIAL_HAIR,
  BARTENDER_FLAIR,
  BARTENDER_GLASSES,
  BARTENDER_HAIR_STYLES,
  BARTENDER_LOOK_KEY,
  BARTENDER_OUTFITS,
  BARTENDER_PRESENTATIONS,
  DEFAULT_BARTENDER_LOOK,
  EYE_GRADIENT,
  HAIR_GRADIENT,
  SKIN_GRADIENT,
  bartenderForHandle,
  defaultHairFor,
  gradientColor,
  gradientCss,
  loadBartenderLook,
  hairStylesFor,
  sameBartenderLook,
  sanitizeBartenderLook,
  saveBartenderLook,
  type BartenderLook,
} from "@/lib/bartender";
import { SHOP_ITEMS } from "@/lib/shop";

beforeEach(() => {
  window.localStorage.clear();
});

const CATEGORY_GROUPS: Record<string, string> = {
  presentation: "Character",
  face: "Character",
  "skin-color": "Character",
  "backdrop-color": "Character",
  hair: "Hair",
  "hair-color": "Hair",
  "facial-hair": "Hair",
  eyes: "Face",
  "eye-color": "Face",
  expression: "Face",
  glasses: "Face",
  clothing: "Outfit",
  flair: "Outfit",
};

function openCategory(id: string) {
  fireEvent.click(screen.getByRole("tab", { name: CATEGORY_GROUPS[id] ?? id }));
}

describe("bartender look", () => {
  it("keeps a valid look, fills missing parts and clamps color sliders", () => {
    const saved: BartenderLook = {
      presentation: "female",
      face: "heart",
      skinTone: 72,
      backdropTone: 64,
      hair: "waves",
      hairTone: 83,
      eyes: "sparkle",
      eyeTone: 52,
      expression: "grin",
      glasses: "heart",
      facialHair: "full",
      outfit: "vest",
      flair: "crown",
    };
    expect(sanitizeBartenderLook(saved)).toEqual(saved);
    expect(
      sanitizeBartenderLook({
        skinTone: 999,
        backdropTone: -20,
        hair: "not-real",
        flair: "not-real",
        eyes: "bogus",
      }),
    ).toEqual({
      ...DEFAULT_BARTENDER_LOOK,
      skinTone: 100,
      backdropTone: 0,
    });
    expect(sanitizeBartenderLook(null)).toEqual(DEFAULT_BARTENDER_LOOK);
    expect(sanitizeBartenderLook({ expression: "bogus" }).expression).toBe("smile");
    expect(sanitizeBartenderLook({ expression: "shy" }).expression).toBe("shy");
    expect(sanitizeBartenderLook({ eyes: "wink" }).expression).toBe("smile");
    expect(sanitizeBartenderLook({ presentation: "female", hair: "short" }).hair).toBe(
      defaultHairFor("female"),
    );
    expect(sanitizeBartenderLook({ presentation: "male", hair: "curls" }).hair).toBe(
      defaultHairFor("male"),
    );
    expect(sanitizeBartenderLook({ presentation: "female", hair: "curls" }).hair).toBe("curls");
  });

  it("maps old saved looks and colors to the new sliders and defaults", () => {
    expect(
      sanitizeBartenderLook({
        skin: "deep",
        backdrop: "mint",
        hairColor: "teal",
        eyeColor: "green",
        eyes: "round",
        outfit: "sunset",
      }),
    ).toMatchObject({
      presentation: "female",
      outfit: "vest",
      skinTone: 84,
      backdropTone: 20,
      hairTone: 84,
      eyeTone: 40,
      eyes: "bright",
    });
    expect(sanitizeBartenderLook({ outfit: "bowtie" })).toMatchObject({
      presentation: "male",
      outfit: "tuxedo",
    });
    expect(sanitizeBartenderLook({ outfit: "emerald" })).toMatchObject({
      presentation: "female",
      outfit: "vest",
    });
    expect(sanitizeBartenderLook({ eyes: "round" })).toMatchObject({ eyes: "bright" });
  });

  it("starts male bartenders in the Standard Tuxedo and female bartenders in the Vest Uniform", () => {
    expect(DEFAULT_BARTENDER_LOOK.presentation).toBe("male");
    expect(DEFAULT_BARTENDER_LOOK.outfit).toBe("tuxedo");
    expect(DEFAULT_BARTENDER_LOOK.eyes).toBe("soft");
    expect(BARTENDER_OUTFITS.find((outfit) => outfit.id === "tuxedo")).toMatchObject({
      name: "Standard Tuxedo",
      price: 0,
    });
    expect(BARTENDER_OUTFITS.find((outfit) => outfit.id === "vest")).toMatchObject({
      name: "Vest Uniform",
      price: 0,
    });
  });

  it("offers many face, hair, eye, glasses and facial hair choices", () => {
    expect(BARTENDER_FACES.length).toBeGreaterThanOrEqual(7);
    expect(BARTENDER_HAIR_STYLES.length).toBeGreaterThanOrEqual(16);
    expect(BARTENDER_EYE_STYLES.length).toBeGreaterThanOrEqual(14);
    expect(BARTENDER_EXPRESSIONS.length).toBeGreaterThanOrEqual(10);
    expect(BARTENDER_GLASSES.length).toBeGreaterThanOrEqual(14);
    expect(BARTENDER_FACIAL_HAIR.length).toBeGreaterThanOrEqual(15);
    expect(new Set(BARTENDER_HAIR_STYLES.map((entry) => entry.id)).size).toBe(BARTENDER_HAIR_STYLES.length);
    const maleHair = hairStylesFor("male");
    const femaleHair = hairStylesFor("female");
    expect(maleHair.length).toBeGreaterThanOrEqual(10);
    expect(femaleHair.length).toBeGreaterThanOrEqual(10);
    expect(maleHair.length + femaleHair.length).toBe(BARTENDER_HAIR_STYLES.length);
    const maleHairIds = new Set(maleHair.map((entry) => entry.id));
    expect(femaleHair.every((entry) => !maleHairIds.has(entry.id))).toBe(true);
    expect(new Set(BARTENDER_EYE_STYLES.map((entry) => entry.id)).size).toBe(BARTENDER_EYE_STYLES.length);
    expect(new Set(BARTENDER_EXPRESSIONS.map((entry) => entry.id)).size).toBe(BARTENDER_EXPRESSIONS.length);
    expect(new Set(BARTENDER_GLASSES.map((entry) => entry.id)).size).toBe(BARTENDER_GLASSES.length);
    expect(new Set(BARTENDER_FACIAL_HAIR.map((entry) => entry.id)).size).toBe(BARTENDER_FACIAL_HAIR.length);
  });

  it("builds fine colors from the slider gradients", () => {
    expect(gradientColor(SKIN_GRADIENT, 0)).toBe(SKIN_GRADIENT[0]);
    expect(gradientColor(SKIN_GRADIENT, 100)).toBe(SKIN_GRADIENT[SKIN_GRADIENT.length - 1]);
    expect(gradientColor(HAIR_GRADIENT, 50)).toMatch(/^#[0-9a-f]{6}$/);
    expect(gradientColor(EYE_GRADIENT, 50)).not.toBe(gradientColor(EYE_GRADIENT, 51));
    expect(gradientColor(BACKDROP_GRADIENT, 40)).not.toBe(gradientColor(BACKDROP_GRADIENT, 41));
    expect(gradientCss(SKIN_GRADIENT)).toContain("linear-gradient(90deg");
    expect(gradientCss(SKIN_GRADIENT)).toContain("0%");
    expect(gradientCss(SKIN_GRADIENT)).toContain("100%");
  });

  it("compares two looks field by field", () => {
    expect(sameBartenderLook(DEFAULT_BARTENDER_LOOK, { ...DEFAULT_BARTENDER_LOOK })).toBe(true);
    expect(sameBartenderLook(DEFAULT_BARTENDER_LOOK, { ...DEFAULT_BARTENDER_LOOK, skinTone: 35 })).toBe(false);
    expect(sameBartenderLook(DEFAULT_BARTENDER_LOOK, { ...DEFAULT_BARTENDER_LOOK, glasses: "tiny" })).toBe(false);
    expect(sameBartenderLook(DEFAULT_BARTENDER_LOOK, { ...DEFAULT_BARTENDER_LOOK, expression: "grin" })).toBe(false);
  });

  it("saves and loads the look in this browser", () => {
    expect(loadBartenderLook()).toEqual(DEFAULT_BARTENDER_LOOK);
    const custom: BartenderLook = {
      ...DEFAULT_BARTENDER_LOOK,
      presentation: "female",
      face: "soft",
      skinTone: 70,
      backdropTone: 33,
      hair: "bob",
      hairTone: 44,
      eyes: "gentle",
      eyeTone: 61,
      expression: "shy",
      glasses: "monocle",
      facialHair: "sideburns",
      outfit: "vest",
    };
    saveBartenderLook(custom);
    expect(JSON.parse(window.localStorage.getItem(BARTENDER_LOOK_KEY) || "{}")).toMatchObject(custom);
    expect(loadBartenderLook()).toEqual(custom);
  });

  it("gives a maker without a saved look a steady bartender from their handle", () => {
    const first = bartenderForHandle("@maya_mixes");
    expect(first).toEqual(bartenderForHandle("@maya_mixes"));
    expect(first.flair).toBe("none");
    expect(first.outfit).toBe(first.presentation === "female" ? "vest" : "tuxedo");
    expect(first.skinTone).toBeGreaterThanOrEqual(0);
    expect(first.skinTone).toBeLessThanOrEqual(100);
    expect(first.hairTone).toBeGreaterThanOrEqual(0);
    expect(first.hairTone).toBeLessThanOrEqual(100);
    expect(BARTENDER_FACES.some((entry) => entry.id === first.face)).toBe(true);
    expect(hairStylesFor(first.presentation).some((entry) => entry.id === first.hair)).toBe(true);
    expect(BARTENDER_EYE_STYLES.some((entry) => entry.id === first.eyes)).toBe(true);
    expect(BARTENDER_EXPRESSIONS.some((entry) => entry.id === first.expression)).toBe(true);
    expect(bartenderForHandle("@other_maker")).not.toEqual(first);
  });
});

describe("bartender avatar", () => {
  it("renders the parts and slider colors of a look", () => {
    const look: BartenderLook = {
      presentation: "female",
      face: "heart",
      skinTone: 78,
      backdropTone: 40,
      hair: "long",
      hairTone: 77,
      eyes: "sparkle",
      eyeTone: 66,
      expression: "playful",
      glasses: "square",
      facialHair: "full",
      outfit: "hoodie",
      flair: "crown",
    };
    const { container } = render(<BartenderAvatar look={look} size={96} />);
    const avatar = container.querySelector(".ba-badge");
    expect(avatar).toBeTruthy();
    expect(avatar?.getAttribute("data-bartender-presentation")).toBe("female");
    expect(avatar?.getAttribute("data-bartender-face")).toBe("heart");
    expect(avatar?.getAttribute("data-bartender-skin-tone")).toBe("78");
    expect(avatar?.getAttribute("data-bartender-skin-color")).toBe(gradientColor(SKIN_GRADIENT, 78));
    expect(avatar?.getAttribute("data-bartender-backdrop-tone")).toBe("40");
    expect(avatar?.getAttribute("data-bartender-backdrop-color")).toBe(gradientColor(BACKDROP_GRADIENT, 40));
    expect(avatar?.getAttribute("data-bartender-hair")).toBe("long");
    expect(avatar?.getAttribute("data-bartender-hair-tone")).toBe("77");
    expect(avatar?.getAttribute("data-bartender-eyes")).toBe("sparkle");
    expect(avatar?.getAttribute("data-bartender-eye-tone")).toBe("66");
    expect(avatar?.getAttribute("data-bartender-expression")).toBe("playful");
    expect(avatar?.getAttribute("data-bartender-glasses")).toBe("square");
    expect(avatar?.getAttribute("data-bartender-facial-hair")).toBe("full");
    expect(avatar?.getAttribute("data-bartender-outfit")).toBe("hoodie");
    expect(avatar?.getAttribute("data-bartender-flair")).toBe("crown");
    expect(container.querySelectorAll("path, circle, ellipse, rect").length).toBeGreaterThan(10);
  });

  it("uses the slider backdrop color and draws every face, hair, eye, glasses and facial hair type", () => {
    const { container, rerender } = render(
      <BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, backdropTone: 55, outfit: "tuxedo" }} />,
    );
    const backdrop = gradientColor(BACKDROP_GRADIENT, 55);
    expect(container.querySelector(`circle[fill="${backdrop}"]`)).toBeTruthy();

    for (const face of BARTENDER_FACES) {
      rerender(<BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, face: face.id }} />);
      expect(container.querySelectorAll(".ba-badge path, .ba-badge circle, .ba-badge ellipse, .ba-badge rect").length).toBeGreaterThan(6);
    }
    for (const hair of BARTENDER_HAIR_STYLES) {
      rerender(
        <BartenderAvatar
          look={{ ...DEFAULT_BARTENDER_LOOK, presentation: hair.presentation, hair: hair.id }}
        />,
      );
      expect(container.querySelectorAll(".ba-badge path, .ba-badge circle, .ba-badge rect").length).toBeGreaterThan(6);
    }
    for (const eyes of BARTENDER_EYE_STYLES) {
      rerender(<BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, eyes: eyes.id }} />);
      expect(container.querySelectorAll(".ba-badge path, .ba-badge circle, .ba-badge ellipse").length).toBeGreaterThan(6);
    }
    for (const expression of BARTENDER_EXPRESSIONS) {
      rerender(<BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, expression: expression.id }} />);
      expect(container.querySelector(".ba-badge")?.getAttribute("data-bartender-expression")).toBe(expression.id);
      expect(container.querySelectorAll(".ba-badge path, .ba-badge circle, .ba-badge ellipse").length).toBeGreaterThan(6);
    }
    for (const glasses of BARTENDER_GLASSES) {
      rerender(<BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, glasses: glasses.id }} />);
      expect(container.querySelectorAll(".ba-badge path, .ba-badge circle, .ba-badge ellipse, .ba-badge rect").length).toBeGreaterThan(6);
    }
    for (const facialHair of BARTENDER_FACIAL_HAIR) {
      rerender(<BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, facialHair: facialHair.id }} />);
      expect(container.querySelectorAll(".ba-badge path, .ba-badge circle, .ba-badge rect").length).toBeGreaterThan(6);
    }
    for (const outfit of BARTENDER_OUTFITS) {
      rerender(<BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, outfit: outfit.id }} />);
      expect(container.querySelectorAll(".ba-badge path, .ba-badge circle, .ba-badge rect").length).toBeGreaterThan(8);
    }
  });

  it("lights both eyes from the same upper-left direction for every eye style", () => {
    const centers: Record<string, [number, number]> = {
      soft: [46.6, 73.4],
      bright: [46.6, 73.4],
      content: [46.6, 73.4],
      sleepy: [46.6, 73.4],
      wide: [46.6, 73.4],
      sparkle: [46.6, 73.4],
      lash: [46.6, 73.4],
      star: [46.6, 73.4],
      gentle: [46.6, 73.4],
      sharp: [48, 72],
      cat: [46.6, 73.4],
      side: [48.7, 75.5],
    };
    const { container, rerender } = render(
      <BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, eyes: "soft", expression: "smile" }} />,
    );

    rerender(<BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, eyes: "happy", expression: "smile" }} />);
    expect(container.querySelectorAll(".ba-eye-shine")).toHaveLength(0);

    rerender(<BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, eyes: "wink", expression: "smile" }} />);
    const winkEyes = [...container.querySelectorAll(".ba-eye-shine")].map((shine) => shine.getAttribute("data-eye"));
    expect(new Set(winkEyes)).toEqual(new Set(["left"]));

    for (const eye of BARTENDER_EYE_STYLES) {
      if (eye.id === "happy" || eye.id === "wink") continue;
      rerender(
        <BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, eyes: eye.id, expression: "smile" }} />,
      );
      const [leftCenter, rightCenter] = centers[eye.id] ?? [46.6, 73.4];
      const eyeY =
        eye.id === "content"
          ? 56.3
          : eye.id === "sleepy"
            ? 56.2
            : eye.id === "sharp"
              ? 55.6
              : 55.4;
      for (const [side, center] of [["left", leftCenter], ["right", rightCenter]] as const) {
        const primary = container.querySelector(
          `.ba-eye-shine[data-eye="${side}"][data-eye-light="primary"]`,
        );
        const secondary = container.querySelector(
          `.ba-eye-shine[data-eye="${side}"][data-eye-light="secondary"]`,
        );
        expect(primary, `${eye.id} ${side} primary glint`).toBeTruthy();
        expect(secondary, `${eye.id} ${side} secondary glint`).toBeTruthy();
        const px = Number(primary?.getAttribute("data-light-x"));
        const py = Number(primary?.getAttribute("data-light-y"));
        const sx = Number(secondary?.getAttribute("data-light-x"));
        const sy = Number(secondary?.getAttribute("data-light-y"));
        // The big glint sits upper-left of the eye center and the small glint sits lower-right.
        expect(px - center).toBeLessThan(-0.5);
        expect(py - eyeY).toBeLessThan(-0.5);
        expect(sx - center).toBeGreaterThan(0.5);
        expect(sy).toBeGreaterThan(py);
      }
      const primaryByEye = ["left", "right"].map((side) => {
        const node = container.querySelector(
          `.ba-eye-shine[data-eye="${side}"][data-eye-light="primary"]`,
        );
        const center = side === "left" ? leftCenter : rightCenter;
        return {
          dx: Number(node?.getAttribute("data-light-x")) - center,
          dy: Number(node?.getAttribute("data-light-y")) - eyeY,
        };
      });
      expect(Math.abs(primaryByEye[0]!.dx - primaryByEye[1]!.dx)).toBeLessThan(0.05);
      expect(Math.abs(primaryByEye[0]!.dy - primaryByEye[1]!.dy)).toBeLessThan(0.05);
    }
  });
});

describe("bartender creator", () => {
  it("uses four basic tabs, groups related controls and changes every control", () => {
    const onChange = vi.fn();
    const onOpenFlairShop = vi.fn();
    const onOpenWardrobeShop = vi.fn();
    render(
      <BartenderCreator
        look={DEFAULT_BARTENDER_LOOK}
        savedLook={DEFAULT_BARTENDER_LOOK}
        bought={["shop:flair:crown", "shop:outfit:hoodie"]}
        onChange={onChange}
        onSave={() => {}}
        onOpenFlairShop={onOpenFlairShop}
        onOpenWardrobeShop={onOpenWardrobeShop}
      />,
    );

    expect(screen.getByRole("button", { name: "Save bartender" })).toHaveProperty("disabled", true);
    expect(screen.getByRole("status").textContent).toContain("Saved.");
    expect(screen.queryByRole("combobox", { name: "Customization category" })).toBeNull();
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual(["Character", "Face", "Hair", "Outfit"]);
    expect(screen.getByRole("tab", { name: "Character" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("button", { name: /^Hair: / })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Eyes: / })).toBeNull();
    expect(screen.getAllByRole("button", { name: /^Face: / })).toHaveLength(BARTENDER_FACES.length);

    fireEvent.click(screen.getByRole("button", { name: "Bartender: Female" }));
    expect(onChange).toHaveBeenLastCalledWith({
      ...DEFAULT_BARTENDER_LOOK,
      presentation: "female",
      outfit: "vest",
      hair: defaultHairFor("female"),
    });

    fireEvent.change(screen.getByRole("slider", { name: "Backdrop color" }), { target: { value: "40" } });
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_BARTENDER_LOOK, backdropTone: 40 });

    fireEvent.change(screen.getByRole("slider", { name: "Skin color" }), { target: { value: "84" } });
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_BARTENDER_LOOK, skinTone: 84 });

    fireEvent.click(screen.getByRole("button", { name: "Face: Heart" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_BARTENDER_LOOK, face: "heart" });
    expect(screen.getByRole("button", { name: "Bartender: Male" })).toBeTruthy();

    openCategory("hair");
    expect(screen.getByRole("tab", { name: "Hair" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("button", { name: /^Face: / })).toBeNull();
    expect(screen.getByRole("slider", { name: "Hair color" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /^Hair: / })).toHaveLength(
      hairStylesFor("male").length,
    );
    expect(screen.getAllByRole("button", { name: /^Facial hair: / })).toHaveLength(
      BARTENDER_FACIAL_HAIR.length,
    );
    fireEvent.click(screen.getByRole("button", { name: "Hair: Side part" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_BARTENDER_LOOK, hair: "side-part" });

    fireEvent.change(screen.getByRole("slider", { name: "Hair color" }), { target: { value: "84" } });
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_BARTENDER_LOOK, hairTone: 84 });

    fireEvent.click(screen.getByRole("button", { name: "Facial hair: Handlebar" }));
    expect(onChange).toHaveBeenLastCalledWith({
      ...DEFAULT_BARTENDER_LOOK,
      facialHair: "handlebar",
    });

    openCategory("eyes");
    expect(screen.getByRole("tab", { name: "Face" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("button", { name: /^Hair: / })).toBeNull();
    expect(screen.getAllByRole("button", { name: /^Eyes: / })).toHaveLength(BARTENDER_EYE_STYLES.length);
    expect(screen.getByRole("slider", { name: "Eye color" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /^Expression: / })).toHaveLength(
      BARTENDER_EXPRESSIONS.length,
    );
    expect(screen.getAllByRole("button", { name: /^Glasses: / })).toHaveLength(BARTENDER_GLASSES.length);
    fireEvent.click(screen.getByRole("button", { name: "Eyes: Sparkle" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_BARTENDER_LOOK, eyes: "sparkle" });

    fireEvent.change(screen.getByRole("slider", { name: "Eye color" }), { target: { value: "40" } });
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_BARTENDER_LOOK, eyeTone: 40 });

    fireEvent.click(screen.getByRole("button", { name: "Expression: Grin" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_BARTENDER_LOOK, expression: "grin" });

    fireEvent.click(screen.getByRole("button", { name: "Glasses: Heart frames" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_BARTENDER_LOOK, glasses: "heart" });

    openCategory("clothing");
    expect(screen.getByRole("tab", { name: "Outfit" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("button", { name: /^Eyes: / })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Clothing: Vest Uniform" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_BARTENDER_LOOK, outfit: "vest" });

    fireEvent.click(screen.getByRole("button", { name: "Clothing: Cozy Hoodie" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_BARTENDER_LOOK, outfit: "hoodie" });

    fireEvent.click(screen.getByRole("button", { name: "Clothing: Denim Jacket, 100 points in the shop" }));
    expect(onOpenWardrobeShop).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(13);

    fireEvent.click(screen.getByRole("button", { name: "Flair: Gold Crown" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_BARTENDER_LOOK, flair: "crown" });

    fireEvent.click(screen.getByRole("button", { name: "Flair: Disco Halo, 140 points in the shop" }));
    expect(onOpenFlairShop).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(14);

    fireEvent.click(screen.getByRole("button", { name: "Open flair shop" }));
    expect(onOpenFlairShop).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole("button", { name: "Open wardrobe shop" }));
    expect(onOpenWardrobeShop).toHaveBeenCalledTimes(2);
  });

  it("shows basic tabs with grouped controls inside the sticky bartender preview", () => {
    render(
      <BartenderCreator
        look={DEFAULT_BARTENDER_LOOK}
        savedLook={DEFAULT_BARTENDER_LOOK}
        bought={[]}
        onChange={() => {}}
        onSave={() => {}}
        onOpenFlairShop={() => {}}
        onOpenWardrobeShop={() => {}}
      />,
    );
    const sticky = document.querySelector(".bartender-sticky");
    const panel = () => document.querySelector(".bartender-category-panel");
    expect(sticky?.querySelector(".bartender-stage")).toBeTruthy();
    expect(sticky?.querySelector('[role="tablist"]')).toBeTruthy();
    expect(sticky?.querySelectorAll('[role="tab"]')).toHaveLength(4);
    expect(panel()?.getAttribute("data-group")).toBe("character");
    expect(screen.getByRole("tab", { name: "Character" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("slider", { name: "Skin color" })).toBeTruthy();
    expect(screen.getByRole("slider", { name: "Backdrop color" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Hair: / })).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Hair" }));
    expect(panel()?.getAttribute("data-group")).toBe("hair");
    expect(screen.getByRole("tab", { name: "Hair" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getAllByRole("button", { name: /^Hair: / })).toHaveLength(
      hairStylesFor("male").length,
    );
    expect(screen.getByRole("slider", { name: "Hair color" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /^Facial hair: / })).toHaveLength(
      BARTENDER_FACIAL_HAIR.length,
    );
    expect(screen.queryByRole("button", { name: "Bartender: Male" })).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Face" }));
    expect(panel()?.getAttribute("data-group")).toBe("face");
    expect(screen.getByRole("tab", { name: "Face" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getAllByRole("button", { name: /^Eyes: / })).toHaveLength(BARTENDER_EYE_STYLES.length);
    expect(screen.getByRole("slider", { name: "Eye color" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /^Expression: / })).toHaveLength(
      BARTENDER_EXPRESSIONS.length,
    );
    expect(screen.getAllByRole("button", { name: /^Glasses: / })).toHaveLength(BARTENDER_GLASSES.length);
    expect(screen.queryByRole("button", { name: /^Hair: / })).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Outfit" }));
    expect(panel()?.getAttribute("data-group")).toBe("outfit");
    expect(screen.getByRole("tab", { name: "Outfit" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getAllByRole("button", { name: /^Clothing: / })).toHaveLength(
      BARTENDER_OUTFITS.length,
    );
    expect(screen.getAllByRole("button", { name: /^Flair: / })).toHaveLength(BARTENDER_FLAIR.length);
    expect(screen.queryByRole("button", { name: /^Eyes: / })).toBeNull();
    expect(document.querySelector(".bartender-stage .ba-badge")).toBeTruthy();
  });

  it("shows the bartender with each option in every sideways selection", () => {
    render(
      <BartenderCreator
        look={DEFAULT_BARTENDER_LOOK}
        savedLook={DEFAULT_BARTENDER_LOOK}
        bought={["shop:outfit:hoodie", "shop:flair:crown"]}
        onChange={() => {}}
        onSave={() => {}}
        onOpenFlairShop={() => {}}
        onOpenWardrobeShop={() => {}}
      />,
    );
    const previewAvatar = (buttonName: string, attr: string) =>
      screen
        .getByRole("button", { name: buttonName })
        .querySelector(".bartender-visual-preview .ba-badge")
        ?.getAttribute(attr);

    expect(previewAvatar("Bartender: Female", "data-bartender-presentation")).toBe("female");
    expect(previewAvatar("Bartender: Female", "data-bartender-hair")).toBe(defaultHairFor("female"));
    expect(previewAvatar("Bartender: Male", "data-bartender-outfit")).toBe("tuxedo");
    expect(previewAvatar("Face: Heart", "data-bartender-face")).toBe("heart");
    expect(document.querySelectorAll(".bartender-visual-options .bartender-visual-preview .ba-badge")).toHaveLength(
      BARTENDER_PRESENTATIONS.length + BARTENDER_FACES.length,
    );

    openCategory("hair");
    for (const style of hairStylesFor("male")) {
      expect(previewAvatar(`Hair: ${style.name}`, "data-bartender-hair")).toBe(style.id);
    }
    expect(previewAvatar("Facial hair: Full beard", "data-bartender-facial-hair")).toBe("full");
    expect(document.querySelectorAll(".bartender-visual-options .bartender-visual-preview .ba-badge")).toHaveLength(
      hairStylesFor("male").length + BARTENDER_FACIAL_HAIR.length,
    );

    openCategory("eyes");
    for (const style of BARTENDER_EYE_STYLES) {
      expect(previewAvatar(`Eyes: ${style.name}`, "data-bartender-eyes")).toBe(style.id);
    }
    for (const option of BARTENDER_EXPRESSIONS) {
      expect(previewAvatar(`Expression: ${option.name}`, "data-bartender-expression")).toBe(option.id);
    }
    for (const option of BARTENDER_GLASSES) {
      expect(previewAvatar(`Glasses: ${option.name}`, "data-bartender-glasses")).toBe(option.id);
    }
    expect(document.querySelectorAll(".bartender-visual-options .bartender-visual-preview .ba-badge")).toHaveLength(
      BARTENDER_EYE_STYLES.length + BARTENDER_EXPRESSIONS.length + BARTENDER_GLASSES.length,
    );

    openCategory("clothing");
    for (const outfit of BARTENDER_OUTFITS) {
      const label = `Clothing: ${outfit.name}${outfit.price === 0 || outfit.id === "hoodie" ? "" : `, ${outfit.price} points in the shop`}`;
      expect(previewAvatar(label, "data-bartender-outfit")).toBe(outfit.id);
    }
    for (const flair of BARTENDER_FLAIR) {
      const label = `Flair: ${flair.name}${flair.price === 0 || flair.id === "crown" ? "" : `, ${flair.price} points in the shop`}`;
      expect(previewAvatar(label, "data-bartender-flair")).toBe(flair.id);
    }
    expect(document.querySelectorAll(".bartender-visual-options .bartender-visual-preview .ba-badge")).toHaveLength(
      BARTENDER_OUTFITS.length + BARTENDER_FLAIR.length,
    );
    expect(screen.getByRole("button", { name: "Clothing: Denim Jacket, 100 points in the shop" }).textContent).toContain(
      "100 pts",
    );
  });

  it("resets every choice to the default bartender", () => {
    const onChange = vi.fn();
    render(
      <BartenderCreator
        look={{
          ...DEFAULT_BARTENDER_LOOK,
          presentation: "female",
          face: "diamond",
          skinTone: 88,
          backdropTone: 77,
          hair: "curls",
          hairTone: 90,
          eyes: "star",
          eyeTone: 95,
          glasses: "star",
          facialHair: "long-beard",
          outfit: "hoodie",
          flair: "crown",
        }}
        savedLook={DEFAULT_BARTENDER_LOOK}
        bought={["shop:outfit:hoodie", "shop:flair:crown"]}
        onChange={onChange}
        onSave={() => {}}
        onOpenFlairShop={() => {}}
        onOpenWardrobeShop={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Reset bartender to default" }));
    expect(onChange).toHaveBeenCalledWith(DEFAULT_BARTENDER_LOOK);
  });

  it("shows unsaved changes and lets the user save the draft", () => {
    const onSave = vi.fn();
    const draft: BartenderLook = { ...DEFAULT_BARTENDER_LOOK, hair: "side-part", hairTone: 55 };
    const { rerender } = render(
      <BartenderCreator
        look={draft}
        savedLook={DEFAULT_BARTENDER_LOOK}
        bought={[]}
        onChange={() => {}}
        onSave={onSave}
        onOpenFlairShop={() => {}}
        onOpenWardrobeShop={() => {}}
      />,
    );
    expect(screen.getByRole("status").textContent).toContain("Unsaved changes");
    const save = screen.getByRole("button", { name: "Save bartender" });
    expect(save).toHaveProperty("disabled", false);
    expect(save.textContent).toBe("Save bartender");
    fireEvent.click(save);
    expect(onSave).toHaveBeenCalledTimes(1);

    rerender(
      <BartenderCreator
        look={draft}
        savedLook={draft}
        justSaved
        bought={[]}
        onChange={() => {}}
        onSave={onSave}
        onOpenFlairShop={() => {}}
        onOpenWardrobeShop={() => {}}
      />,
    );
    expect(screen.getByRole("status").textContent).toContain("Saved! Your new bartender");
    const savedButton = screen.getByRole("button", { name: "Save bartender" });
    expect(savedButton).toHaveProperty("disabled", true);
    expect(savedButton.textContent).toBe("Saved");
  });

  it("keeps a paid outfit when the bartender style changes", () => {
    const onChange = vi.fn();
    render(
      <BartenderCreator
        look={{ ...DEFAULT_BARTENDER_LOOK, outfit: "hoodie" }}
        savedLook={{ ...DEFAULT_BARTENDER_LOOK, outfit: "hoodie" }}
        bought={["shop:outfit:hoodie"]}
        onChange={onChange}
        onSave={() => {}}
        onOpenFlairShop={() => {}}
        onOpenWardrobeShop={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Bartender: Female" }));
    expect(onChange).toHaveBeenLastCalledWith({
      ...DEFAULT_BARTENDER_LOOK,
      presentation: "female",
      outfit: "hoodie",
      hair: defaultHairFor("female"),
    });
  });

  it("shows only the hair styles for the chosen male or female set", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <BartenderCreator
        look={DEFAULT_BARTENDER_LOOK}
        savedLook={DEFAULT_BARTENDER_LOOK}
        bought={[]}
        onChange={onChange}
        onSave={() => {}}
        onOpenFlairShop={() => {}}
        onOpenWardrobeShop={() => {}}
      />,
    );
    openCategory("hair");
    expect(screen.getAllByRole("button", { name: /^Hair: / })).toHaveLength(
      hairStylesFor("male").length,
    );
    expect(screen.queryByRole("button", { name: "Hair: Voluminous curls" })).toBeNull();
    expect(screen.getByRole("button", { name: "Hair: Classic crop" })).toBeTruthy();

    openCategory("presentation");
    fireEvent.click(screen.getByRole("button", { name: "Bartender: Female" }));
    expect(onChange).toHaveBeenLastCalledWith({
      ...DEFAULT_BARTENDER_LOOK,
      presentation: "female",
      outfit: "vest",
      hair: defaultHairFor("female"),
    });

    const femaleLook: BartenderLook = {
      ...DEFAULT_BARTENDER_LOOK,
      presentation: "female",
      outfit: "vest",
      hair: defaultHairFor("female"),
    };
    rerender(
      <BartenderCreator
        look={femaleLook}
        savedLook={femaleLook}
        bought={[]}
        onChange={onChange}
        onSave={() => {}}
        onOpenFlairShop={() => {}}
        onOpenWardrobeShop={() => {}}
      />,
    );
    openCategory("hair");
    expect(screen.getAllByRole("button", { name: /^Hair: / })).toHaveLength(
      hairStylesFor("female").length,
    );
    expect(screen.getByRole("button", { name: "Hair: Voluminous curls" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Hair: Classic crop" })).toBeNull();

    openCategory("presentation");
    fireEvent.click(screen.getByRole("button", { name: "Bartender: Male" }));
    expect(onChange).toHaveBeenLastCalledWith({
      ...DEFAULT_BARTENDER_LOOK,
      presentation: "male",
      outfit: "tuxedo",
      hair: defaultHairFor("male"),
    });
  });

  it("lists every paid outfit and flair in the Community shop with the same price", () => {
    const shopFlair = SHOP_ITEMS.filter((item) => item.kind === "flair");
    const paidFlair = BARTENDER_FLAIR.filter((flair) => flair.price > 0);
    expect(shopFlair).toHaveLength(paidFlair.length);
    for (const flair of paidFlair) {
      expect(shopFlair.find((item) => item.id === `shop:flair:${flair.id}`)?.price).toBe(flair.price);
    }

    const shopOutfits = SHOP_ITEMS.filter((item) => item.kind === "outfit");
    const paidOutfits = BARTENDER_OUTFITS.filter((outfit) => outfit.price > 0);
    expect(shopOutfits).toHaveLength(paidOutfits.length);
    for (const outfit of paidOutfits) {
      expect(shopOutfits.find((item) => item.id === `shop:outfit:${outfit.id}`)?.price).toBe(outfit.price);
    }
    expect(shopOutfits.some((item) => item.refId === "tuxedo" || item.refId === "vest")).toBe(false);
  });
});
