// Bottle and bowl art for the Pour Together screens. The Pour Together modes
// use the same bar look as Speed Pour, so known ingredients reuse the Speed
// Pour bottle and garnish art, and every other ingredient gets a bottle in
// its own pour colour.

import type { WheelEvent } from "react";

import { BAR_BY_ID, type BarItem, type ItemId } from "@/lib/speed-pour";
import { TOGETHER_BAR, type TogetherIngredient } from "@/lib/together";
import { GarnishBowlArt, MixerBottleArt, SpiritBottleArt } from "../../../game/art";

export type IngredientKind = "spirit" | "mixer" | "garnish";

const BAR_MATCH: { test: RegExp; id: ItemId }[] = [
  { test: /^vodka/i, id: "vodka" },
  { test: /^gin\b/i, id: "gin" },
  { test: /^whisk(e)?y/i, id: "whiskey" },
  { test: /^rum\b/i, id: "rum" },
  { test: /^bourbon/i, id: "bourbon" },
  { test: /^tequila/i, id: "tequila" },
  { test: /^brandy/i, id: "brandy" },
  { test: /^triple sec/i, id: "triple_sec" },
  { test: /^campari/i, id: "campari" },
  { test: /^sweet verm/i, id: "sweet_vermouth" },
  { test: /^dry verm/i, id: "dry_vermouth" },
  { test: /^aperol/i, id: "aperol" },
  { test: /^prosecco/i, id: "prosecco" },
  { test: /^coffee (liq|liqueur)/i, id: "coffee_liqueur" },
  { test: /^cola/i, id: "cola" },
  { test: /^tonic/i, id: "tonic" },
  { test: /^orange peel/i, id: "orange_peel" },
  { test: /^orange/i, id: "orange" },
  { test: /^lime wedge/i, id: "lime_wedge" },
  { test: /^lime/i, id: "lime" },
  { test: /^lemon wedge/i, id: "lemon_wedge" },
  { test: /^lemon/i, id: "lemon" },
  { test: /^mint/i, id: "mint" },
  { test: /^cherry/i, id: "cherry" },
  { test: /^soda/i, id: "soda" },
  { test: /^ginger beer/i, id: "ginger_beer" },
  { test: /^cranberry/i, id: "cranberry" },
  { test: /^simple syrup/i, id: "simple_syrup" },
  { test: /^(aromatic )?bitters/i, id: "bitters" },
  { test: /^grenadine/i, id: "grenadine" },
  { test: /^pineapple/i, id: "pineapple" },
  { test: /^coconut/i, id: "coconut" },
  { test: /^espresso/i, id: "espresso" },
  { test: /^olive/i, id: "olive" },
  { test: /^salt/i, id: "salt" },
  { test: /^sugar/i, id: "sugar" },
];

function barItemFor(name: string): BarItem | null {
  const match = BAR_MATCH.find((entry) => entry.test.test(name));
  return match ? BAR_BY_ID[match.id] : null;
}

/** The tile size group for an ingredient: spirit bottle, mixer bottle or bowl. */
export function ingredientKind(name: string): IngredientKind {
  return barItemFor(name)?.group ?? "mixer";
}

/** The bar garnish for an ingredient name, or null for a liquid. */
export function garnishIdFor(name: string): ItemId | null {
  const item = barItemFor(name);
  return item?.group === "garnish" ? item.id : null;
}

function parseHex(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}

/** Darken (negative amount) or lighten (positive amount) a hex colour. */
function shade(hex: string, amount: number): string {
  const rgb = parseHex(hex) ?? [155, 184, 200];
  const target = amount < 0 ? 0 : 255;
  const t = Math.min(1, Math.abs(amount));
  const mix = (value: number) => Math.round(value + (target - value) * t);
  return `#${rgb.map((value) => mix(value).toString(16).padStart(2, "0")).join("")}`;
}

/** A screw-cap bottle in the pour colour, for ingredients with no Speed Pour art. */
function GenericBottleArt({ name, color }: { name: string; color: string }) {
  const glass = parseHex(color) ? color : "#9bb8c8";
  const deep = shade(glass, -0.3);
  const cap = shade(glass, -0.48);
  const label = (name.split(/\s+/)[0] ?? name).toUpperCase();
  const labelLength = Math.min(23, label.length * 5);
  return (
    <svg viewBox="0 0 60 112" aria-hidden="true">
      <rect x="22" y="3" width="16" height="9" rx="2.5" fill={cap} />
      <rect x="24" y="4.6" width="7" height="1.8" rx=".9" fill="#ffffff" opacity=".35" />
      <path
        d="M24 12 H36 V24 C42 28 48 35 48 45 L48 99 C48 105 43 109 37 109 L23 109 C17 109 12 105 12 99 L12 45 C12 35 18 28 24 24 Z"
        fill={glass}
      />
      <path d="M12 84 L12 99 C12 105 17 109 23 109 L37 109 C43 109 48 105 48 99 L48 84 Z" fill={deep} opacity=".6" />
      <path
        d="M17.5 48 C17.5 40 21 34.5 25 31.5 L25 103 C20.5 102 17.5 98.5 17.5 93 Z"
        fill="#ffffff"
        opacity=".25"
      />
      <rect x="23" y="14" width="14" height="2.4" rx="1.2" fill="#000000" opacity=".18" />
      <rect x="15" y="56" width="30" height="32" rx="3" fill="#f5ead4" />
      <rect x="17.5" y="58.5" width="25" height="27" rx="1.8" fill="none" stroke={deep} strokeWidth="1" opacity=".7" />
      <text
        x="30"
        y="73.5"
        textAnchor="middle"
        fontSize="6.6"
        fontWeight="800"
        fill="#2a1a10"
        textLength={labelLength}
        lengthAdjust="spacingAndGlyphs"
      >
        {label}
      </text>
      <rect x="22" y="78" width="16" height="2.4" rx="1.2" fill={cap} />
    </svg>
  );
}

/** The bar art for one ingredient tile. */
export function IngredientArt({ name, color }: { name: string; color: string }) {
  const item = barItemFor(name);
  if (item?.group === "spirit") return <SpiritBottleArt item={item} />;
  if (item?.group === "mixer") return <MixerBottleArt item={item} />;
  if (item?.group === "garnish") return <GarnishBowlArt item={item} />;
  return <GenericBottleArt name={name} color={color} />;
}

const BAR_ROWS: { kind: IngredientKind; label: string }[] = [
  { kind: "spirit", label: "Bottles" },
  { kind: "mixer", label: "Mixers and ingredients" },
  { kind: "garnish", label: "Garnishes" },
];

/** On a mouse wheel, a sideways swipe over a shelf moves that shelf. */
function scrollShelf(event: WheelEvent<HTMLDivElement>) {
  const shelf = event.currentTarget;
  if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) shelf.scrollLeft += event.deltaY;
}

/**
 * The bar for every Pour Together mode: three shelves in Speed Pour order.
 * Each shelf scrolls sideways through the core bar (bottles, mixers and
 * garnishes). A done item dims and shows a check but stays tappable: a tap on
 * a done item is an overpour. A wrong tap flashes red.
 */
export function TogetherTileBar({
  picks,
  wrong,
  onPick,
  counts,
  locked = false,
  className,
}: {
  picks: string[];
  wrong: string | null;
  onPick: (tile: TogetherIngredient) => void;
  /** How many taps each item needs. Without it, every item takes one tap. */
  counts?: Record<string, number> | undefined;
  /** True while the drink is served and the next one is coming up. */
  locked?: boolean | undefined;
  className?: string | undefined;
}) {
  return (
    <div className={className ? `together-tiles ${className}` : "together-tiles"} role="group" aria-label="Ingredients">
      {BAR_ROWS.map((row) => (
        <div
          key={row.kind}
          className={`together-tile-row together-tile-row-${row.kind}`}
          role="group"
          aria-label={`${row.label}. Swipe sideways for more.`}
          onWheel={scrollShelf}
        >
          {TOGETHER_BAR.filter((tile) => ingredientKind(tile.name) === row.kind).map((tile) => {
            const need = counts ? (counts[tile.name] ?? 0) : 1;
            const got = picks.filter((pick) => pick === tile.name).length;
            const done = need > 0 && got >= need;
            const partial = need > 1 && got > 0 && !done;
            const state = done ? " done" : partial ? " part" : tile.name === wrong ? " bad" : "";
            return (
              <button
                key={tile.name}
                type="button"
                className={`together-tile together-tile-${row.kind}${state}`}
                onClick={() => onPick(tile)}
                disabled={locked}
              >
                <span className="together-tile-art" aria-hidden="true">
                  <IngredientArt name={tile.name} color={tile.color} />
                </span>
                {tile.name}
                {done ? (
                  <b aria-hidden="true">✓</b>
                ) : need > 1 ? (
                  <em className="together-tile-need" aria-hidden="true">
                    {got > 0 ? `${got}/${need}` : `×${need}`}
                  </em>
                ) : null}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
