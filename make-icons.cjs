// Turns the Pour logos into the phone app's launcher icons, splash art and web icons.
// The lime is drawn from mobile/assets/logo-mark.svg at high resolution and scaled down,
// so every size has clean edges. Nothing is composited on a black plate: the launcher
// icons sit on the light brand cream, and the art used on dark screens stays transparent.
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const SRC = "mobile/assets";
const RES = "android/app/src/main/res";
const MARK_SVG = path.join(SRC, "logo-mark.svg");
const WORD = path.join(SRC, "logo-wordmark.png");
const CREAM = "#F4F8E9"; // the light plate behind the lime, never black

const sizes = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const px = (base, d) => Math.round(base * sizes[d]);

// One high-resolution render of the lime, shared by every output.
let MARK = null;
const markBuffer = async () => {
  if (!MARK) {
    MARK = await sharp(fs.readFileSync(MARK_SVG), { density: 384 })
      .resize(2048, 2048, { kernel: "lanczos3" })
      .png()
      .toBuffer();
  }
  return MARK;
};

// The lime alone, centred on a transparent square.
const markSquare = async (size, pad = 0) => {
  const inner = Math.max(1, Math.round(size * (1 - pad * 2)));
  const mark = await sharp(await markBuffer())
    .resize(inner, inner, { kernel: "lanczos3" })
    .png()
    .toBuffer();
  const before = Math.floor((size - inner) / 2);
  const after = size - inner - before;
  const padded = await sharp(mark)
    .extend({ top: before, bottom: after, left: before, right: after, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  return sharp(padded).resize(size, size, { kernel: "lanczos3" }).png().toBuffer();
};

// A launcher icon: the lime on a light plate, rounded or round, so no black shows.
const iconOnPlate = async (size, shape, markScale) => {
  const plate =
    shape === "circle"
      ? `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="${CREAM}"/>`
      : `<rect width="${size}" height="${size}" rx="${(size * 0.22).toFixed(2)}" fill="${CREAM}"/>`;
  const art = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${plate}</svg>`,
  );
  const inner = Math.round(size * markScale);
  const mark = await sharp(await markBuffer())
    .resize(inner, inner, { kernel: "lanczos3" })
    .png()
    .toBuffer();
  const off = Math.round((size - inner) / 2);
  return sharp(art, { density: 72 })
    .resize(size, size)
    .composite([{ input: mark, top: off, left: off }])
    .png()
    .toBuffer();
};

const wordAt = async (width) =>
  sharp(WORD).trim().resize({ width, kernel: "lanczos3" }).png().toBuffer();

(async () => {
  // The mark the web and phone screens use, straight from the vector.
  fs.writeFileSync(path.join(SRC, "logo-mark.png"), await markSquare(1024));

  for (const [d, s] of Object.entries(sizes)) {
    const size = px(48, d);
    // 1. Legacy launcher icons: the lime on the light plate.
    await sharp(await iconOnPlate(size, "square", 0.8)).toFile(path.join(RES, `mipmap-${d}`, "ic_launcher.png"));
    await sharp(await iconOnPlate(size, "circle", 0.74)).toFile(path.join(RES, `mipmap-${d}`, "ic_launcher_round.png"));

    // 2. Adaptive icon foreground: the lime alone, inside the safe zone of the 108dp square.
    const fgSize = px(108, d);
    const fgMark = await markSquare(Math.round(fgSize * 0.62));
    const pad = Math.round((fgSize - Math.round(fgSize * 0.62)) / 2);
    await sharp({ create: { width: fgSize, height: fgSize, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: fgMark, top: pad, left: pad }])
      .png()
      .toFile(path.join(RES, `mipmap-${d}`, "ic_launcher_foreground.png"));

    // 3. Splash art: the lime with the Pour wordmark under it, on a clear screen.
    const word = await wordAt(px(200, d));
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
    const word = await wordAt(px(210, d));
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

  // Web icons: the tab icon and the start-up screen's own art. Each is opaque, so no
  // home screen or tab strip ever paints its own black behind the lime.
  fs.writeFileSync(path.join(SRC, "icon-192.png"), await iconOnPlate(192, "square", 0.8));
  fs.writeFileSync(path.join(SRC, "icon-512.png"), await iconOnPlate(512, "square", 0.8));
  fs.writeFileSync(path.join(SRC, "icon-180.png"), await iconOnPlate(180, "square", 0.8));
  fs.writeFileSync(path.join("public", "favicon.png"), await iconOnPlate(256, "square", 0.8));
  fs.writeFileSync(path.join("public", "apple-touch-icon.png"), await iconOnPlate(180, "square", 0.8));

  // The start-up screen's art, inlined by the build: transparent, drawn at 3x its size.
  const boot = await markSquare(512);
  const bootWord = await wordAt(640);
  fs.writeFileSync(
    path.join(SRC, "boot.json"),
    JSON.stringify({
      mark: `data:image/png;base64,${boot.toString("base64")}`,
      word: `data:image/png;base64,${bootWord.toString("base64")}`,
    }),
  );
  console.log("icons written");
})();
