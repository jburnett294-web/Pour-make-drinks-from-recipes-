// A single-page build for the phone app: everything bundled into one HTML file,
// with no server of its own, so it can live inside an Android APK.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { viteSingleFile } from "vite-plugin-singlefile";
import path from "node:path";
import fs from "node:fs";

// The start-up screen, with the logo art inlined, handed to main.tsx as a string.
const bootPlugin = () => ({
  name: "pour-boot-screen",
  transformIndexHtml(html: string) {
    // The tab icon is Pour's lime, inlined so the page stays a single file.
    const icon = fs.readFileSync(path.resolve(__dirname, "mobile/assets/icon-192.png"));
    return html.replaceAll("{{ICON}}", `data:image/png;base64,${icon.toString("base64")}`);
  },
  resolveId(id: string) {
    if (id === "virtual:pour-boot") return "\0virtual:pour-boot";
    return null;
  },
  load(id: string) {
    if (id !== "\0virtual:pour-boot") return null;
    const art = JSON.parse(fs.readFileSync(path.resolve(__dirname, "mobile/assets/boot.json"), "utf8"));
    const html = fs.readFileSync(path.resolve(__dirname, "mobile/boot.html"), "utf8")
      .replace("{{MARK}}", art.mark)
      .replace("{{WORD}}", art.word);
    return `export const BOOT_HTML = ${JSON.stringify(html)};`;
  },
});

// The published page calls its own server, which checks the account first.
// A later phone build must point this at the published site URL instead.
const ADVANCED_ASSISTANT_URL = "/api/assistant";

// The app has no server of its own, so its account calls go to the live site.
const POUR_API_URL = "https://mixandpour-8leswb-preview.freebuff.site";

export default defineConfig({
  plugins: [bootPlugin(), react(), tailwindcss(), tsConfigPaths(), viteSingleFile()],
  define: {
    "import.meta.env.VITE_ADVANCED_ASSISTANT_URL": JSON.stringify(ADVANCED_ASSISTANT_URL),
    __POUR_API_URL__: JSON.stringify(POUR_API_URL),
  },
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  // The phone build uses no file from public/: everything it needs is inlined.
  // Copying public/ would only add unused files to the APK.
  publicDir: false,
  build: {
    outDir: "mobile/www",
    emptyOutDir: true,
    // One file, no code splitting, no separate assets.
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    rollupOptions: { input: path.resolve(__dirname, "mobile/index.html") },
  },
});
