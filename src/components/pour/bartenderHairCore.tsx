// Shared color utilities for hair, facial hair and face details.
export type HairColors = {
  base: string;
  light: string;
  glow: string;
  shade: string;
  deep: string;
};

export function mixHex(from: string, to: string, amount: number): string {
  const parse = (hex: string) => {
    const value = hex.replace("#", "");
    if (value.length !== 6) return null;
    const num = Number.parseInt(value, 16);
    if (Number.isNaN(num)) return null;
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255] as const;
  };
  const a = parse(from);
  const b = parse(to);
  if (!a || !b) return from;
  const mix = (index: 0 | 1 | 2) =>
    Math.round(a[index] + (b[index] - a[index]) * amount)
      .toString(16)
      .padStart(2, "0");
  return `#${mix(0)}${mix(1)}${mix(2)}`;
}

export function hairPalette(hex: string): HairColors {
  return {
    base: hex,
    light: mixHex(hex, "#f2b67c", 0.4),
    glow: mixHex(hex, "#ffe0b2", 0.58),
    shade: mixHex(hex, "#1c0d07", 0.36),
    deep: mixHex(hex, "#120805", 0.56),
  };
}
