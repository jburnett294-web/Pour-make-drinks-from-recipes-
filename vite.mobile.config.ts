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

// The phone build has no server, so the Advanced assistant calls the public
// API worker. The web build keeps its own /api route.
const ADVANCED_ASSISTANT_URL =
  "https://pour-advanced-ai-3t28t6-preview.freebuff.site/api/advanced-assistant";

export default defineConfig({
  plugins: [bootPlugin(), react(), tailwindcss(), tsConfigPaths(), viteSingleFile()],
  define: {
    "import.meta.env.VITE_ADVANCED_ASSISTANT_URL": JSON.stringify(ADVANCED_ASSISTANT_URL),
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
