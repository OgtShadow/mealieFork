import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";

const path = relative => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  // For a server that runs under a path such as /mealie/
  base: process.env.SUB_PATH || "/",
  plugins: [
    react(),
    VitePWA({
      manifest: false, // The backend serves it, see mealie/routes/spa/manifest.py
      injectRegister: false, // See src/app/serviceWorker.js
      workbox: {
        globPatterns: ["**/*.{js,css,html}", "favicon.ico"],
        navigateFallback: "index.html",
        // Pages of the backend
        navigateFallbackDenylist: [/\/(api|docs|redoc|openapi\.json)(\/|\?|$)/],
      },
    }),
  ],
  resolve: {
    // Lets the API client copied from upstream keep its import paths
    alias: [
      { find: "~/lib/api", replacement: path("src/api/mealie") },
      { find: "~/nuxt", replacement: path("src/api/nuxt.js") },
      { find: /^sse\.js$/, replacement: path("src/api/sse.js") },
    ],
  },
  server: {
    port: 3001,
    proxy: { "^/(api/|manifest\\.webmanifest)": process.env.MEALIE_URL || "http://localhost:9000" },
    // Mealie's own texts and names of foods, kept where upstream has them
    fs: { allow: [path("."), path("../frontend/app/lang/messages"), path("../mealie/repos/seed/resources/foods/locales")] },
  },
  // The backend gives files in _nuxt/ a long cache lifetime
  build: { assetsDir: "_nuxt" },
  test: { environment: "jsdom", setupFiles: "src/test/setup.js" },
});
