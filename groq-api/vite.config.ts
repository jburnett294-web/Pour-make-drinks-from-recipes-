import { resolve } from "node:path";

import { defineConfig } from "vite";

const root = resolve(process.cwd(), "groq-api");
const src = resolve(process.cwd(), "src");

export default defineConfig({
  root,
  resolve: { alias: { "@": src } },
  // The app server helper reads these only when no key option is passed. The
  // Worker always passes the site secret, so this keeps the bundle Worker-safe.
  define: { "process.env": "({})" },
  build: {
    lib: {
      entry: resolve(root, "worker.ts"),
      formats: ["es"],
      fileName: () => "worker.mjs",
    },
    outDir: "dist",
    emptyOutDir: true,
    target: "es2022",
    minify: true,
  },
});
