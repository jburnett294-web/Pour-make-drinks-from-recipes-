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
  presentation: "Face",
  face: "Face",
  eyes: "Eyes",
  hair: "Hair",
  clothing: "Outfit",
  expression: "Face",
  glasses: "Eyes",
  flair: "Outfit",
  beard: "Hair",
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
      hair: "long-waves",
      hairTone: 83,
      eyes: "sparkle",
      eyeTone: 52,
      expression: "grin",
      glasses: "heart",
      facialHair: "none",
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
    expect(sanitizeBartenderLook({ presentation: "female", hair: "curls" }).hair).toBe(
      "curly-cascade",
    );
  });

  it("matches the reference lists in order and preserves every style when saved", () => {
    const expected = {
      male: [
        "Classic Sweep",
        "Messy Waves",
        "Curly Top",
        "Textured Crop",
        "Quiff",
        "Side Part",
        "Crew Cut",
        "Fade",
        "Pompadour",
        "Spiky Hair",
        "Curtain Fringe",
        "Man Bun",
        "Long Flow",
        "Undercut",
        "Taper Fade",
        "Wavy Fringe",
      ],
      female: [
        "Long Waves",
        "Curly Cascade",
        "Sleek Straight",
        "Messy Bun",
        "High Ponytail",
        "Half Up Bun",
        "Braided Crown",
        "Beach Waves",
        "Side Braid",
        "Double Buns",
        "Curtain Bangs",
        "Layered Cut",
        "Short Bob",
        "Pixie Cut",
        "Elegant Updo",
        "High Bun",
      ],
    };
    for (const presentation of ["male", "female"] as const) {
      expect(hairStylesFor(presentation).map((s) => s.name)).toEqual(expected[presentation]);
      for (const { id } of hairStylesFor(presentation)) {
        const look = {
          ...DEFAULT_BARTENDER_LOOK,
          presentation,
          hair: id,
          hairTone: 31,
        };
        expect(sanitizeBartenderLook(look)).toEqual(look);
      }
    }
    expect(
      sanitizeBartenderLook({
        presentation: "female",
        hair: "blonde-bob",
        hairTone: 60,
      }),
    ).toMatchObject({ hair: "short-bob", hairTone: 10 });
    expect(
      sanitizeBartenderLook({
        presentation: "male",
        hair: "side-sweep",
        hairTone: 36,
      }),
    ).toMatchObject({ hair: "classic-sweep", hairTone: 11 });
    expect(
      sanitizeBartenderLook({
        presentation: "male",
        hair: "side-sweep",
        hairTone: 72,
      }),
    ).toMatchObject({ hair: "classic-sweep", hairTone: 72 });
  });

  it("keeps legacy styles in the correct set when importing saved looks", () => {
    expect(sanitizeBartenderLook({ presentation: "female", hair: "afro" }).hair).toBe(
      "curly-cascade",
    );
    expect(sanitizeBartenderLook({ presentation: "male", hair: "afro" }).hair).toBe("curly-top");
    expect(sanitizeBartenderLook({ presentation: "female", hair: "waves" }).hair).toBe(
      "long-waves",
    );
    expect(sanitizeBartenderLook({ presentation: "male", hair: "short" }).hair).toBe(
      "classic-sweep",
    );
    expect(sanitizeBartenderLook({ presentation: "female", hair: "__proto__" }).hair).toBe(
      "long-waves",
    );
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
    expect(sanitizeBartenderLook({ eyes: "round" })).toMatchObject({
      eyes: "bright",
    });
  });

  it("starts with the male bartender in a tuxedo and offers both free outfits", () => {
    expect(DEFAULT_BARTENDER_LOOK.presentation).toBe("male");
    expect(DEFAULT_BARTENDER_LOOK.hair).toBe(defaultHairFor("male"));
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

  it("round-trips the new studio styles through saved profiles", () => {
    for (const { id: hair, presentation } of BARTENDER_HAIR_STYLES) {
      for (const eyes of ["almond", "doe", "siren", "hooded"] as const) {
        for (const face of ["taper", "peach", "sculpt"] as const) {
          const look = {
            ...DEFAULT_BARTENDER_LOOK,
            hair,
            presentation,
            eyes,
            face,
          };
          saveBartenderLook(look);
          expect(loadBartenderLook()).toEqual(look);
        }
      }
    }
  });
  it("offers many face, hair, eye, glasses and facial hair choices", () => {
    expect(BARTENDER_FACES.length).toBeGreaterThanOrEqual(10);
    expect(BARTENDER_HAIR_STYLES.length).toBe(32);
    expect(BARTENDER_EYE_STYLES.length).toBeGreaterThanOrEqual(18);
    expect(BARTENDER_EXPRESSIONS.length).toBeGreaterThanOrEqual(10);
    expect(BARTENDER_GLASSES.length).toBeGreaterThanOrEqual(14);
    expect(BARTENDER_FACIAL_HAIR.length).toBeGreaterThanOrEqual(15);
    expect(new Set(BARTENDER_HAIR_STYLES.map((entry) => entry.id)).size).toBe(
      BARTENDER_HAIR_STYLES.length,
    );
    const maleHair = hairStylesFor("male");
    const femaleHair = hairStylesFor("female");
    expect(maleHair.length).toBe(16);
    expect(femaleHair.length).toBe(16);
    expect(maleHair.length + femaleHair.length).toBe(BARTENDER_HAIR_STYLES.length);
    const maleHairIds = new Set(maleHair.map((entry) => entry.id));
    expect(femaleHair.every((entry) => !maleHairIds.has(entry.id))).toBe(true);
    expect(new Set(BARTENDER_EYE_STYLES.map((entry) => entry.id)).size).toBe(
      BARTENDER_EYE_STYLES.length,
    );
    expect(new Set(BARTENDER_EXPRESSIONS.map((entry) => entry.id)).size).toBe(
      BARTENDER_EXPRESSIONS.length,
    );
    expect(new Set(BARTENDER_GLASSES.map((entry) => entry.id)).size).toBe(BARTENDER_GLASSES.length);
    expect(new Set(BARTENDER_FACIAL_HAIR.map((entry) => entry.id)).size).toBe(
      BARTENDER_FACIAL_HAIR.length,
    );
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
    expect(
      sameBartenderLook(DEFAULT_BARTENDER_LOOK, {
        ...DEFAULT_BARTENDER_LOOK,
        skinTone: 35,
      }),
    ).toBe(false);
    expect(
      sameBartenderLook(DEFAULT_BARTENDER_LOOK, {
        ...DEFAULT_BARTENDER_LOOK,
        glasses: "tiny",
      }),
    ).toBe(false);
    expect(
      sameBartenderLook(DEFAULT_BARTENDER_LOOK, {
        ...DEFAULT_BARTENDER_LOOK,
        expression: "grin",
      }),
    ).toBe(false);
  });

  it("chooses a vest by default and preserves explicitly selected outfits", () => {
    const raw = { presentation: "female", facialHair: "full" };
    expect(sanitizeBartenderLook(raw)).toMatchObject({ outfit: "vest", facialHair: "none" });
    expect(sanitizeBartenderLook({ ...raw, outfit: "invalid" }).outfit).toBe("vest");
    expect(sanitizeBartenderLook({ ...raw, outfit: "tuxedo" }).outfit).toBe("tuxedo");
    expect(sanitizeBartenderLook({ ...raw, outfit: "hoodie" }).outfit).toBe("hoodie");
    expect(sanitizeBartenderLook({ presentation: "male", facialHair: "full" }).facialHair).toBe(
      "full",
    );
    const women = Array.from({ length: 48 }, (_, i) => bartenderForHandle("maker" + i)).filter(
      (l) => l.presentation === "female",
    );
    expect(women.length).toBeGreaterThan(0);
    expect(women.every((l) => l.facialHair === "none" && l.outfit === "vest")).toBe(true);
  });

  it("saves and loads the look in this browser", () => {
    expect(loadBartenderLook()).toEqual(DEFAULT_BARTENDER_LOOK);
    const custom: BartenderLook = {
      ...DEFAULT_BARTENDER_LOOK,
      presentation: "female",
      face: "soft",
      skinTone: 70,
      backdropTone: 33,
      hair: "short-bob",
      hairTone: 44,
      eyes: "gentle",
      eyeTone: 61,
      expression: "shy",
      glasses: "monocle",
      facialHair: "sideburns",
      outfit: "vest",
    };
    const normalized = { ...custom, facialHair: "none" };
    saveBartenderLook(custom);
    expect(JSON.parse(window.localStorage.getItem(BARTENDER_LOOK_KEY) || "{}")).toMatchObject(
      normalized,
    );
    expect(loadBartenderLook()).toEqual(normalized);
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
  it("uses a separate circular clip for each portrait and badge", () => {
    const { container } = render(
      <>
        <BartenderAvatar variant="portrait" size={312} />
        <BartenderAvatar size={42} />
      </>,
    );
    const ids = new Set<string>();
    for (const svg of container.querySelectorAll(".ba-badge")) {
      expect(svg.getAttribute("width")).toBe(svg.getAttribute("height"));
      expect(svg.getAttribute("viewBox")).toBe("0 0 120 120");
      const clip = svg.querySelector("clipPath")!;
      expect(clip.querySelector('circle[r="60"]')).toBeTruthy();
      ids.add(clip.id);
      const group = svg.querySelector('g[clip-path="url(#' + clip.id + ')"]')!;
      expect(group.querySelectorAll("[data-hair-layer]")).toHaveLength(2);
      expect(group.querySelector(".ba-eye-shine")).toBeTruthy();
    }
    expect(ids.size).toBe(2);
  });

  it("renders the parts and slider colors of a look", () => {
    const look: BartenderLook = {
      presentation: "female",
      face: "heart",
      skinTone: 78,
      backdropTone: 40,
      hair: "sleek-straight",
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
    expect(avatar?.getAttribute("data-bartender-skin-color")).toBe(
      gradientColor(SKIN_GRADIENT, 78),
    );
    expect(avatar?.getAttribute("data-bartender-backdrop-tone")).toBe("40");
    expect(avatar?.getAttribute("data-bartender-backdrop-color")).toBe(
      gradientColor(BACKDROP_GRADIENT, 40),
    );
    expect(avatar?.getAttribute("data-bartender-hair")).toBe("sleek-straight");
    expect(avatar?.getAttribute("data-bartender-hair-tone")).toBe("77");
    expect(avatar?.getAttribute("data-bartender-eyes")).toBe("sparkle");
    expect(avatar?.getAttribute("data-bartender-eye-tone")).toBe("66");
    expect(avatar?.getAttribute("data-bartender-expression")).toBe("playful");
    expect(avatar?.getAttribute("data-bartender-glasses")).toBe("square");
    expect(avatar?.getAttribute("data-bartender-facial-hair")).toBe("none");
    expect(avatar?.getAttribute("data-bartender-outfit")).toBe("hoodie");
    expect(avatar?.getAttribute("data-bartender-flair")).toBe("crown");
    expect(container.querySelectorAll("path, circle, ellipse, rect").length).toBeGreaterThan(10);
  });

  it("keeps the same facial drawing through all 32 hairstyle choices and tint changes", () => {
    const { container, rerender } = render(<BartenderAvatar look={DEFAULT_BARTENDER_LOOK} />);
    function geometry(selector: string) {
      const nodes = Array.from(
        container.querySelectorAll(selector + " :is(path,g,ellipse,circle)"),
      );
      expect(nodes.length).toBeGreaterThan(0);
      return nodes.map((n) =>
        ["d", "transform", "cx", "cy", "r", "rx", "ry"].map((k) => n.getAttribute(k)),
      );
    }
    expect(BARTENDER_HAIR_STYLES).toHaveLength(32);
    for (const presentation of ["male", "female"] as const) {
      const look = {
        ...DEFAULT_BARTENDER_LOOK,
        presentation,
        face: "soft" as const,
        eyeGap: 43,
        eyeSize: 65,
        cheek: 71,
        jaw: 27,
      };
      rerender(<BartenderAvatar look={look} />);
      const face = geometry('[data-feature="face"]');
      for (const hair of hairStylesFor(presentation)) {
        rerender(<BartenderAvatar look={{ ...look, hair: hair.id }} variant="portrait" />);
        expect(geometry('[data-feature="face"]'), hair.id).toEqual(face);
        const strokes = geometry('[data-hair-layer="front"]');
        rerender(
          <BartenderAvatar
            look={{ ...look, hair: hair.id, hairTone: 85, eyeTone: 68, skinTone: 89 }}
            variant="badge"
          />,
        );
        expect(geometry('[data-feature="face"]'), hair.id).toEqual(face);
        expect(geometry('[data-hair-layer="front"]'), hair.id).toEqual(strokes);
        expect(container.querySelectorAll(".ba-eye-shine")).toHaveLength(4);
      }
    }
  });

  it("fits the beard to the jaw and the moustache to the expression, using the selected dye", () => {
    const male = { ...DEFAULT_BARTENDER_LOOK, facialHair: "full" as const, hairTone: 81 };
    const { container, rerender } = render(<BartenderAvatar look={male} />);
    const contour = (part: number) =>
      container.querySelectorAll("[data-beard] clipPath path")[part]?.getAttribute("d");
    const beard = contour(0);
    const moustache = contour(1);
    expect(beard).toBeTruthy();
    expect(moustache).toBeTruthy();
    const pigment = () =>
      container
        .querySelector("[data-beard] linearGradient stop:nth-child(2)")
        ?.getAttribute("stop-color");
    const dye = pigment();
    expect(dye).toBeTruthy();
    expect(
      container
        .querySelector("[data-hair-layer=front] linearGradient stop:nth-child(2)")
        ?.getAttribute("stop-color"),
    ).toBe(dye);
    rerender(<BartenderAvatar look={{ ...male, width: 100, jaw: 100 }} />);
    expect(contour(0)).not.toBe(beard);
    expect(contour(1)).toBe(moustache);
    rerender(<BartenderAvatar look={{ ...male, expression: "laugh", hairTone: 35 }} />);
    expect(contour(1)).not.toBe(moustache);
    expect(pigment()).not.toBe(dye);
    rerender(<BartenderAvatar look={{ ...male, presentation: "female" }} />);
    expect(container.querySelector("[data-beard]")).toBeNull();
  });

  it("uses the slider backdrop color and draws every face, hair, eye, glasses and facial hair type", () => {
    const { container, rerender } = render(
      <BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, backdropTone: 55, outfit: "tuxedo" }} />,
    );
    const backdrop = gradientColor(BACKDROP_GRADIENT, 55);
    expect(container.querySelector(`circle[fill="${backdrop}"]`)).toBeTruthy();

    for (const face of BARTENDER_FACES) {
      rerender(<BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, face: face.id }} />);
      expect(
        container.querySelectorAll(
          ".ba-badge path, .ba-badge circle, .ba-badge ellipse, .ba-badge rect",
        ).length,
      ).toBeGreaterThan(6);
    }
    const silhouettes = new Set<string>();
    for (const hair of BARTENDER_HAIR_STYLES) {
      rerender(
        <BartenderAvatar
          look={{
            ...DEFAULT_BARTENDER_LOOK,
            presentation: hair.presentation,
            hair: hair.id,
          }}
        />,
      );
      const paths = container.querySelectorAll("[data-hair-layer] path");
      expect(container.querySelectorAll("[data-hair-layer]")).toHaveLength(2);
      expect(paths.length).toBeGreaterThanOrEqual(10);
      expect(container.querySelector('[data-feature="face"] [data-feature="eyes"]')).toBeTruthy();
      expect(container.querySelector('[data-feature="face"] [data-feature="mouth"]')).toBeTruthy();
      expect(Array.from(paths).some((p) => /undefined|NaN/.test(p.getAttribute("d") ?? ""))).toBe(
        false,
      );
      expect(container.querySelector("[data-hair-layer] image")).toBeNull();
      expect(container.querySelector("[data-hair-layer=front]")).toHaveAttribute(
        "data-style",
        hair.id,
      );
      silhouettes.add(Array.from(paths, (p) => p.getAttribute("d")).join(" "));
    }
    expect(silhouettes.size).toBe(BARTENDER_HAIR_STYLES.length);
    for (const eyes of BARTENDER_EYE_STYLES) {
      rerender(<BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, eyes: eyes.id }} />);
      expect(
        container.querySelectorAll(".ba-badge path, .ba-badge circle, .ba-badge ellipse").length,
      ).toBeGreaterThan(6);
    }
    for (const expression of BARTENDER_EXPRESSIONS) {
      rerender(<BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, expression: expression.id }} />);
      expect(container.querySelector(".ba-badge")?.getAttribute("data-bartender-expression")).toBe(
        expression.id,
      );
      expect(
        container.querySelectorAll(".ba-badge path, .ba-badge circle, .ba-badge ellipse").length,
      ).toBeGreaterThan(6);
    }
    for (const glasses of BARTENDER_GLASSES) {
      rerender(<BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, glasses: glasses.id }} />);
      expect(
        container.querySelectorAll(
          ".ba-badge path, .ba-badge circle, .ba-badge ellipse, .ba-badge rect",
        ).length,
      ).toBeGreaterThan(6);
    }
    for (const facialHair of BARTENDER_FACIAL_HAIR) {
      rerender(<BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, facialHair: facialHair.id }} />);
      expect(
        container.querySelectorAll(".ba-badge path, .ba-badge circle, .ba-badge rect").length,
      ).toBeGreaterThan(6);
    }
    for (const outfit of BARTENDER_OUTFITS) {
      rerender(<BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, outfit: outfit.id }} />);
      expect(container.querySelector("[data-uniform]")).toHaveAttribute(
        "data-uniform",
        outfit.kind,
      );
      expect(
        container.querySelectorAll(".ba-badge path, .ba-badge circle, .ba-badge rect").length,
      ).toBeGreaterThan(8);
    }
  });

  it("lights both eyes from the same upper-left direction for every eye style", () => {
    const centers: Record<string, [number, number]> = { side: [49, 75] };
    const { container, rerender } = render(
      <BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, eyes: "soft", expression: "smile" }} />,
    );

    rerender(
      <BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, eyes: "happy", expression: "smile" }} />,
    );
    expect(container.querySelectorAll(".ba-eye-shine")).toHaveLength(0);

    rerender(
      <BartenderAvatar look={{ ...DEFAULT_BARTENDER_LOOK, eyes: "wink", expression: "smile" }} />,
    );
    const winkEyes = [...container.querySelectorAll(".ba-eye-shine")].map((shine) =>
      shine.getAttribute("data-eye"),
    );
    expect(new Set(winkEyes)).toEqual(new Set(["left"]));

    for (const eye of BARTENDER_EYE_STYLES) {
      if (eye.id === "happy" || eye.id === "wink") continue;
      rerender(
        <BartenderAvatar
          look={{
            ...DEFAULT_BARTENDER_LOOK,
            eyes: eye.id,
            expression: "smile",
          }}
        />,
      );
      const [leftCenter, rightCenter] = centers[eye.id] ?? [47, 73];
      const eyeY = 59;
      for (const [side, center] of [
        ["left", leftCenter],
        ["right", rightCenter],
      ] as const) {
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
  const male: BartenderLook = {
    ...DEFAULT_BARTENDER_LOOK,
    presentation: "male",
    hair: "classic-sweep",
    hairTone: 11,
  };
  it("uses four feature tabs, groups related controls and changes every control", () => {
    const onChange = vi.fn();
    const onOpenFlairShop = vi.fn();
    const onOpenWardrobeShop = vi.fn();
    render(
      <BartenderCreator
        look={male}
        savedLook={male}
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
    expect(tabs.map((tab) => tab.textContent)).toEqual(["Face", "Eyes", "Hair", "Outfit"]);
    expect(screen.getByRole("tab", { name: "Face" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("button", { name: /^Hair: / })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Eyes: / })).toBeNull();
    expect(screen.getAllByRole("button", { name: /^Face: / })).toHaveLength(BARTENDER_FACES.length);

    fireEvent.click(screen.getByRole("button", { name: "Bartender: Female" }));
    expect(onChange).toHaveBeenLastCalledWith({
      ...male,
      presentation: "female",
      outfit: "vest",
      hair: defaultHairFor("female"),
    });

    openCategory("hair");
    fireEvent.change(screen.getByRole("slider", { name: "Backdrop color" }), {
      target: { value: "40" },
    });
    expect(onChange).toHaveBeenLastCalledWith({ ...male, backdropTone: 40 });

    openCategory("face");
    fireEvent.change(screen.getByRole("slider", { name: "Skin color" }), {
      target: { value: "84" },
    });
    expect(onChange).toHaveBeenLastCalledWith({ ...male, skinTone: 84 });

    fireEvent.click(screen.getByRole("button", { name: "Face: Heart" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...male, face: "heart" });
    expect(screen.getByRole("button", { name: "Bartender: Male" })).toBeTruthy();

    openCategory("hair");
    expect(screen.getByRole("tab", { name: "Hair" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("button", { name: /^Face: / })).toBeNull();
    expect(screen.getByRole("slider", { name: "Hair color" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /^Hair: / })).toHaveLength(
      hairStylesFor("male").length,
    );
    openCategory("beard");
    expect(screen.getAllByRole("button", { name: /^Facial hair: / })).toHaveLength(
      BARTENDER_FACIAL_HAIR.length,
    );
    openCategory("hair");
    fireEvent.click(screen.getByRole("button", { name: "Hair: Side Part" }));
    expect(onChange).toHaveBeenLastCalledWith({
      ...male,
      hair: "side-part",
      hairTone: 10,
    });

    fireEvent.change(screen.getByRole("slider", { name: "Hair color" }), {
      target: { value: "84" },
    });
    expect(onChange).toHaveBeenLastCalledWith({ ...male, hairTone: 84 });

    openCategory("beard");
    fireEvent.click(screen.getByRole("button", { name: "Facial hair: Handlebar" }));
    expect(onChange).toHaveBeenLastCalledWith({
      ...male,
      facialHair: "handlebar",
    });

    openCategory("eyes");
    expect(screen.getByRole("tab", { name: "Eyes" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("button", { name: /^Hair: / })).toBeNull();
    expect(screen.getAllByRole("button", { name: /^Eyes: / })).toHaveLength(
      BARTENDER_EYE_STYLES.length,
    );
    expect(screen.getByRole("slider", { name: "Eye color" })).toBeTruthy();
    openCategory("expression");
    expect(screen.getAllByRole("button", { name: /^Expression: / })).toHaveLength(
      BARTENDER_EXPRESSIONS.length,
    );
    openCategory("glasses");
    expect(screen.getAllByRole("button", { name: /^Glasses: / })).toHaveLength(
      BARTENDER_GLASSES.length,
    );
    openCategory("eyes");
    fireEvent.click(screen.getByRole("button", { name: "Eyes: Sparkle" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...male, eyes: "sparkle" });

    fireEvent.change(screen.getByRole("slider", { name: "Eye color" }), {
      target: { value: "40" },
    });
    expect(onChange).toHaveBeenLastCalledWith({ ...male, eyeTone: 40 });

    openCategory("expression");
    fireEvent.click(screen.getByRole("button", { name: "Expression: Grin" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...male, expression: "grin" });

    openCategory("glasses");
    fireEvent.click(screen.getByRole("button", { name: "Glasses: Heart frames" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...male, glasses: "heart" });

    openCategory("clothing");
    expect(screen.getByRole("tab", { name: "Outfit" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("button", { name: /^Eyes: / })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Clothing: Vest Uniform" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...male, outfit: "vest" });

    fireEvent.click(screen.getByRole("button", { name: "Clothing: Cozy Hoodie" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...male, outfit: "hoodie" });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Clothing: Denim Jacket, 100 points in the shop",
      }),
    );
    expect(onOpenWardrobeShop).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(13);

    openCategory("flair");
    fireEvent.click(screen.getByRole("button", { name: "Flair: Gold Crown" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...male, flair: "crown" });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Flair: Disco Halo, 140 points in the shop",
      }),
    );
    expect(onOpenFlairShop).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(14);

    fireEvent.click(screen.getByRole("button", { name: "Open flair shop" }));
    expect(onOpenFlairShop).toHaveBeenCalledTimes(2);

    openCategory("clothing");
    fireEvent.click(screen.getByRole("button", { name: "Open wardrobe shop" }));
    expect(onOpenWardrobeShop).toHaveBeenCalledTimes(2);
  });

  it("persists independent face controls, clamps invalid values and detects edits", () => {
    const updated = {
      ...male,
      jaw: 75,
      cheek: 26,
      height: 57,
      width: 65,
      eyeGap: 43,
      eyeSize: 71,
      brow: 3,
      nose: 2,
      lips: 4,
      freckles: 1,
      blush: 33,
    };
    expect(sanitizeBartenderLook(updated)).toEqual(updated);
    expect(sameBartenderLook(male, updated)).toBe(false);
    expect(sanitizeBartenderLook({ ...updated, eyeGap: -22, nose: 8 })).toMatchObject({
      eyeGap: 0,
      nose: 4,
    });
  });
  it("shows a bartender preview for each style and filters hair by name", () => {
    render(
      <BartenderCreator
        look={male}
        savedLook={male}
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

    expect(screen.getByRole("button", { name: "Bartender: Male" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(previewAvatar("Face: Heart", "data-bartender-face")).toBe("heart");
    expect(
      document.querySelectorAll(".bartender-visual-options .bartender-visual-preview .ba-badge"),
    ).toHaveLength(BARTENDER_FACES.length + BARTENDER_EXPRESSIONS.length);

    openCategory("hair");
    for (const style of hairStylesFor("male")) {
      expect(previewAvatar(`Hair: ${style.name}`, "data-bartender-hair")).toBe(style.id);
    }
    const search = screen.getByRole("searchbox", { name: "Search hairstyles" });
    fireEvent.change(search, { target: { value: " CURLY " } });
    expect(previewAvatar("Hair: Curly Top", "data-bartender-hair")).toBe("curly-top");
    expect(screen.queryByRole("button", { name: "Hair: Quiff" })).toBeNull();
    fireEvent.change(search, { target: { value: "no such style" } });
    expect(screen.getByText(/No matching hairstyles/)).toBeInTheDocument();
    fireEvent.change(search, { target: { value: "" } });
    openCategory("beard");
    expect(previewAvatar("Facial hair: Full beard", "data-bartender-facial-hair")).toBe("full");
    expect(
      document.querySelectorAll(".bartender-visual-options .bartender-visual-preview .ba-badge"),
    ).toHaveLength(BARTENDER_FACIAL_HAIR.length + hairStylesFor("male").length);

    openCategory("eyes");
    for (const style of BARTENDER_EYE_STYLES) {
      expect(previewAvatar(`Eyes: ${style.name}`, "data-bartender-eyes")).toBe(style.id);
    }
    openCategory("expression");
    for (const option of BARTENDER_EXPRESSIONS) {
      expect(previewAvatar(`Expression: ${option.name}`, "data-bartender-expression")).toBe(
        option.id,
      );
    }
    openCategory("glasses");
    for (const option of BARTENDER_GLASSES) {
      expect(previewAvatar(`Glasses: ${option.name}`, "data-bartender-glasses")).toBe(option.id);
    }
    expect(
      document.querySelectorAll(".bartender-visual-options .bartender-visual-preview .ba-badge"),
    ).toHaveLength(BARTENDER_EYE_STYLES.length + BARTENDER_GLASSES.length);

    openCategory("clothing");
    for (const outfit of BARTENDER_OUTFITS) {
      const label = `Clothing: ${outfit.name}${outfit.price === 0 || outfit.id === "hoodie" ? "" : `, ${outfit.price} points in the shop`}`;
      expect(previewAvatar(label, "data-bartender-outfit")).toBe(outfit.id);
    }
    openCategory("flair");
    for (const flair of BARTENDER_FLAIR) {
      const label = `Flair: ${flair.name}${flair.price === 0 || flair.id === "crown" ? "" : `, ${flair.price} points in the shop`}`;
      expect(previewAvatar(label, "data-bartender-flair")).toBe(flair.id);
    }
    expect(
      document.querySelectorAll(".bartender-visual-options .bartender-visual-preview .ba-badge"),
    ).toHaveLength(BARTENDER_OUTFITS.length + BARTENDER_FLAIR.length);
    openCategory("clothing");
    expect(
      screen.getByRole("button", {
        name: "Clothing: Denim Jacket, 100 points in the shop",
      }).textContent,
    ).toContain("100 pts");
  });

  it("resets every choice to the default bartender", () => {
    const onChange = vi.fn();
    render(
      <BartenderCreator
        look={{
          ...male,
          presentation: "female",
          face: "diamond",
          skinTone: 88,
          backdropTone: 77,
          hair: "curly-cascade",
          hairTone: 90,
          eyes: "star",
          eyeTone: 95,
          glasses: "star",
          facialHair: "long-beard",
          outfit: "hoodie",
          flair: "crown",
        }}
        savedLook={male}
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
    const draft: BartenderLook = { ...male, hair: "side-part", hairTone: 55 };
    const { rerender } = render(
      <BartenderCreator
        look={draft}
        savedLook={male}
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
    expect(save.textContent).toBe("Save Character");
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
        look={{ ...male, outfit: "hoodie" }}
        savedLook={{ ...male, outfit: "hoodie" }}
        bought={["shop:outfit:hoodie"]}
        onChange={onChange}
        onSave={() => {}}
        onOpenFlairShop={() => {}}
        onOpenWardrobeShop={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Bartender: Female" }));
    expect(onChange).toHaveBeenLastCalledWith({
      ...male,
      presentation: "female",
      outfit: "hoodie",
      hair: defaultHairFor("female"),
    });
  });

  it("shows only the hair styles for the chosen male or female set", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <BartenderCreator
        look={male}
        savedLook={male}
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
    expect(screen.queryByRole("button", { name: "Hair: Curly Cascade" })).toBeNull();
    expect(screen.getByRole("button", { name: "Hair: Classic Sweep" })).toBeTruthy();

    openCategory("presentation");
    fireEvent.click(screen.getByRole("button", { name: "Bartender: Female" }));
    expect(onChange).toHaveBeenLastCalledWith({
      ...male,
      presentation: "female",
      outfit: "vest",
      hair: defaultHairFor("female"),
    });

    const femaleLook: BartenderLook = {
      ...male,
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
    expect(screen.queryByRole("group", { name: "Facial hair" })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Facial hair:/ })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Hair: Curly Cascade" }).querySelector(".ba-badge"),
    ).toHaveAttribute("data-bartender-hair-tone", "3");
    expect(screen.queryByRole("button", { name: "Hair: Classic Sweep" })).toBeNull();

    openCategory("presentation");
    fireEvent.click(screen.getByRole("button", { name: "Bartender: Male" }));
    expect(onChange).toHaveBeenLastCalledWith({
      ...male,
      presentation: "male",
      outfit: "tuxedo",
      hair: defaultHairFor("male"),
      hairTone: 11,
    });
  });

  it("lists every paid outfit and flair in the Community shop with the same price", () => {
    const shopFlair = SHOP_ITEMS.filter((item) => item.kind === "flair");
    const paidFlair = BARTENDER_FLAIR.filter((flair) => flair.price > 0);
    expect(shopFlair).toHaveLength(paidFlair.length);
    for (const flair of paidFlair) {
      expect(shopFlair.find((item) => item.id === `shop:flair:${flair.id}`)?.price).toBe(
        flair.price,
      );
    }

    const shopOutfits = SHOP_ITEMS.filter((item) => item.kind === "outfit");
    const paidOutfits = BARTENDER_OUTFITS.filter((outfit) => outfit.price > 0);
    expect(shopOutfits).toHaveLength(paidOutfits.length);
    for (const outfit of paidOutfits) {
      expect(shopOutfits.find((item) => item.id === `shop:outfit:${outfit.id}`)?.price).toBe(
        outfit.price,
      );
    }
    expect(shopOutfits.some((item) => item.refId === "tuxedo" || item.refId === "vest")).toBe(
      false,
    );
  });
});
