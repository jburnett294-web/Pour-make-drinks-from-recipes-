import type { BartenderLook } from "@/lib/bartender";

// Each cut, beard and face shares the same cheek and temple anchors.
// The last two values control the breadth and depth of the chin.
export function faceGeometry(l: BartenderLook) {
  const [temple, cheek, jaw, line, chin, length] = (
    {
      oval:
        l.presentation === "male"
          ? [26.4, 26.4, 22.1, 77, 10.9, 90.65]
          : [27.3, 27.9, 23.45, 77.28, 10.75, 91.25],
      taper: [26.5, 24, 16, 77, 6, 89],
      peach: [28, 26.5, 20, 76, 9, 86.8],
      sculpt: [27, 25.5, 22, 77, 7, 89],
      round: [29, 28.5, 22, 77, 12, 87.3],
      square: [27, 26.5, 23.6, 78.5, 14, 87.4],
      heart: [28.5, 25, 16, 76, 4, 87.6],
      long: [25, 23.5, 19.5, 79, 8.8, 92.6],
      soft: [27, 26, 21.4, 76.3, 8.5, 88.2],
      diamond: [25.5, 27, 17.4, 75.6, 5.6, 89],
    } as const
  )[l.face];
  const width = ((l.width ?? 50) - 50) * 0.039;
  const w = temple + width;
  const k = cheek + width + ((l.cheek ?? 50) - 50) * 0.05;
  const j = Math.min(k - 0.6, jaw + width + ((l.jaw ?? 50) - 50) * 0.063);
  const h = length + ((l.height ?? 50) - 50) * 0.057;
  const corner =
    l.face === "square" || l.face === "sculpt" ? 1.3 : l.face === "diamond" ? 5.5 : 3.4;
  const side = (sign: number) => {
    const x = (dx: number) => 60 + sign * dx;
    const chinX = 60;
    const cheekX = x(k);
    const jawX = x(j);
    const bottom = Math.min(chin, j * 0.76);
    return {
      temple: x(w),
      cheek: cheekX,
      jaw: jawX,
      corner: jawX - sign * corner,
      chin: chinX + sign * bottom,
    };
  };
  const a = side(-1),
    b = side(1);
  const path = `M60 16 C${b.temple - 4} 16 ${b.temple} 32 ${b.temple} 50 C${b.temple} 61 ${b.cheek} ${line - 6.8} ${b.jaw} ${line} C${b.corner} ${line + 5.7} ${b.chin} ${h - 0.15} 60 ${h} C${a.chin} ${h + 0.13} ${a.corner} ${line + 5.7} ${a.jaw} ${line} C${a.cheek} ${line - 6.8} ${a.temple} 61 ${a.temple} 50 C${a.temple} 32 ${a.temple + 4} 16 60 16Z`;
  return { path, templeWidth: w, jawWidth: j, cheekWidth: k, chinY: h };
}
