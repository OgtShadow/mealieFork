import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";

const path = relative => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  // Same variable as in the old frontend, for a server that runs under a path such as /mealie/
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
    // Lets the API client copied from the old frontend keep its import paths
    alias: [
      { find: "~/lib/api", replacement: path("src/api/mealie") },
      { find: "~/nuxt", replacement: path("src/api/nuxt.js") },
      { find: /^sse\.js$/, replacement: path("src/api/sse.js") },
    ],
  },
  server: {
    port: 3001,
    proxy: { "^/(api/|manifest\\.webmanifest)": process.env.MEALIE_URL || "http://localhost:9000" },
    // Mealie's translations live in the old frontend
    fs: { allow: [path("."), path("../frontend/app/lang/messages")] },
  },
  // The backend gives files in _nuxt/ a long cache lifetime
  build: { assetsDir: "_nuxt" },
  test: { environment: "jsdom", setupFiles: "src/test/setup.js" },
});
