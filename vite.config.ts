// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import type { Plugin } from "vite";
import { readFile } from "node:fs/promises";
import path from "node:path";

// The phone-sized test page, served by the dev server only. It is never part of a
// production build: the plugin applies to `serve` alone and the page sits outside public/.
const mobileLab: Plugin = {
  name: "pour-mobile-lab",
  // Dev server only: never in `vite build`, never in `vite preview`.
  apply: (_config, env) => env.command === "serve" && !env.isPreview,
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const pathname = (req.url ?? "").split("?")[0] ?? "";
      // The page moved; send any old link or bookmark to the current address.
      if (pathname === "/mobile-lab.html") {
        res.statusCode = 302;
        res.setHeader("Location", "/lab.html");
        res.end();
        return;
      }
      // The Speed Pour playtest page is a built single file beside the app.
      if (pathname === "/speed-pour.html") {
        readFile(path.resolve(__dirname, "app-site/assets/speed-pour.html"), "utf8").then(
          (html) => {
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.setHeader("Cache-Control", "no-store");
            res.end(html);
          },
          // No built game yet: the app answers the link instead.
          () => next(),
        );
        return;
      }
      // Exact path only: any other request goes straight back to the app.
      if (pathname !== "/lab.html") return next();
      readFile(path.resolve(__dirname, "tools/lab.html"), "utf8").then(
        (html) => {
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.end(html);
        },
        // A missing lab page falls through to the app like any unknown URL.
        () => next(),
      );
    });
  },
};

export default defineConfig({
  vite: {
    plugins: [mobileLab],
    server: {
      host: "0.0.0.0",
      port: 3000,
      allowedHosts: true,
    },
  },
  nitro: {
    preset: "node-server",
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
