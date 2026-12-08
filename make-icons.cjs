// Turns the Pour logos into the phone app's launcher icons, splash art and web icons.
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const SRC = "mobile/assets";
const RES = "android/app/src/main/res";
const MARK = path.join(SRC, "logo-mark.png");
const WORD = path.join(SRC, "logo-wordmark.png");
const BG = { r: 0x0d, g: 0x15, b: 0x20, alpha: 1 }; // the app's dark background

const sizes = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const px = (base, d) => Math.round(base * sizes[d]);

// The lime, trimmed to its own edges, on a transparent square.
const exact = (img, w, h) => sharp(img).resize(w, h, { fit: "fill" }).png().toBuffer();
const markSquare = async (size, pad = 0) => {
  const inner = Math.max(1, Math.round(size * (1 - pad * 2)));
  const mark = await exact(await sharp(MARK).trim().toBuffer(), inner, inner);
  // Padding is split so the total is exactly `size`, even when it is an odd number.
  const padTotal = Math.max(0, size - inner);
  const before = Math.floor(padTotal / 2);
  const after = padTotal - before;
  const padded = await sharp(mark).extend({ top: before, bottom: after, left: before, right: after, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  return exact(padded, size, size);
};

(async () => {
  // 1. Legacy launcher icons: the lime on the app's dark background, rounded corners.
  for (const [d, s] of Object.entries(sizes)) {
    const size = px(48, d);
    const mark = await markSquare(size, 0.1);
    const rounded = Buffer.from(
      `<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${size * 0.22}" fill="rgb(13,21,32)"/></svg>`,
    );
    const out = path.join(RES, `mipmap-${d}`, "ic_launcher.png");
    const round = path.join(RES, `mipmap-${d}`, "ic_launcher_round.png");
    const base = sharp(rounded, { density: 72 }).resize(size, size).composite([{ input: mark, top: 0, left: 0 }]).png();
    await base.toFile(out);
    const circle = Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="rgb(13,21,32)"/></svg>`);
    await sharp(circle, { density: 72 }).resize(size, size).composite([{ input: mark, top: 0, left: 0 }]).png().toFile(round);

    // 2. Adaptive icon foreground: the lime inside the safe zone (66% of the 108dp square).
    const fgSize = px(108, d);
    const fgMark = await markSquare(Math.round(fgSize * 0.62));
    const pad = Math.round((fgSize - Math.round(fgSize * 0.62)) / 2);
    await sharp({ create: { width: fgSize, height: fgSize, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: fgMark, top: pad, left: pad }]).png()
      .toFile(path.join(RES, `mipmap-${d}`, "ic_launcher_foreground.png"));

    // 3. Splash art: the lime with the Pour wordmark under it.
    const word = await sharp(WORD).trim().resize({ width: px(200, d) }).png().toBuffer();
    const wordMeta = await sharp(word).metadata();
    const splashW = px(320, d);
    const splashH = px(320, d);
    const markS = px(160, d);
    const splashMark = await markSquare(markS);
    const totalH = markS + px(16, d) + (wordMeta.height ?? 0);
    const top = Math.round((splashH - totalH) / 2);
    await sharp({ create: { width: splashW, height: splashH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([
        { input: splashMark, top, left: Math.round((splashW - markS) / 2) },
        { input: word, top: top + markS + px(16, d), left: Math.round((splashW - (wordMeta.width ?? 0)) / 2) },
      ])
      .png()
      .toFile(path.join(RES, `drawable-port-${d}`, "splash.png"));
  }

  // Landscape splash: the wordmark beside the lime, centred.
  for (const [d] of Object.entries(sizes)) {
    const w = px(480, d), h = px(320, d);
    const markS = px(150, d);
    const word = await sharp(WORD).trim().resize({ width: px(210, d) }).png().toBuffer();
    const wordMeta = await sharp(word).metadata();
    const gap = px(20, d);
    const groupW = markS + gap + (wordMeta.width ?? 0);
    const left = Math.round((w - groupW) / 2);
    const splashMark = await markSquare(markS);
    await sharp({ create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([
        { input: splashMark, top: Math.round((h - markS) / 2), left },
        { input: word, top: Math.round((h - (wordMeta.height ?? 0)) / 2), left: left + markS + gap },
      ])
      .png()
      .toFile(path.join(RES, `drawable-land-${d}`, "splash.png"));
  }

  // Web icons: the tab icon and the start-up screen's own art, inside the single page.
  fs.writeFileSync(path.join(SRC, "icon-192.png"), await markSquare(192, 0));
  fs.writeFileSync(path.join(SRC, "icon-512.png"), await markSquare(512, 0));
  fs.writeFileSync(path.join(SRC, "icon-180.png"), await markSquare(180, 0));
  // The start-up screen's mark, as a data URL the build can inline.
  const boot = await markSquare(320, 0);
  const bootWord = await sharp(WORD).trim().resize({ width: 420 }).png().toBuffer();
  fs.writeFileSync(path.join(SRC, "boot.json"), JSON.stringify({
    mark: `data:image/png;base64,${boot.toString("base64")}`,
    word: `data:image/png;base64,${bootWord.toString("base64")}`,
  }));
  console.log("icons written");
})();
