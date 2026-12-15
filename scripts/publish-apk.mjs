// Copy the latest APK onto both websites, so the landing page download and the
// download page always serve the file from the latest build.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const built = join(root, "android/app/build/outputs/apk/debug/app-debug.apk");
if (!existsSync(built)) {
  console.error(
    "No built APK at android/app/build/outputs/apk/debug/app-debug.apk. Run `npm run apk` first.",
  );
  process.exit(1);
}

const targets = [
  join(root, "app-site/assets/pour-alpha-1.0-polish.apk"),
  join(root, "apk-site/pour-alpha-1.0-polish.apk"),
];
for (const target of targets) copyFileSync(built, target);

// The landing page serves the same single-file bundle that is packed into the APK.
const bundle = join(root, "mobile/www/index.html");
const landingBundle = join(root, "app-site/assets/index.html");
if (existsSync(bundle)) copyFileSync(bundle, landingBundle);
else console.warn("No mobile/www/index.html found; run npm run build:mobile to update the web bundle.");

const bytes = statSync(built).size;
const size = `${(bytes / 1_000_000).toFixed(1)} MB`;

// Keep the file size beside the download button in step with the file.
const pagePath = join(root, "apk-site/index.html");
const page = readFileSync(pagePath, "utf8");
const nextPage = page.replace(/(<p class="size">)[\d.]+ MB/, `$1${size}`);
if (nextPage !== page) writeFileSync(pagePath, nextPage);

const digest = createHash("sha256").update(readFileSync(built)).digest("hex");
console.log(`Copied the ${size} APK (sha256 ${digest.slice(0, 12)}…) to:`);
for (const target of targets) console.log(`  ${relative(root, target)}`);
if (existsSync(bundle)) console.log(`  ${relative(root, landingBundle)} (web bundle)`);
