// The Speed Pour playtest page: one self-contained HTML file, so it can sit
// beside the app on the preview site without touching the app bundle or APK.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import path from "node:path";

export default defineConfig({
  root: path.resolve(__dirname, "game"),
  plugins: [react(), viteSingleFile()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  publicDir: false,
  build: {
    outDir: path.resolve(__dirname, "game-dist"),
    emptyOutDir: true,
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    rollupOptions: { input: path.resolve(__dirname, "game/index.html") },
  },
});
