import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const path = relative => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  // Same variable as in the old frontend, for a server that runs under a path such as /mealie/
  base: process.env.SUB_PATH || "/",
  plugins: [react()],
  resolve: {
    // Lets the API client copied from the old frontend keep its import paths
    alias: { "~/lib/api": path("src/api/mealie"), "~/nuxt": path("src/api/nuxt.js") },
  },
  server: {
    port: 3001,
    proxy: { "/api": process.env.MEALIE_URL || "http://localhost:9000" },
    // Mealie's translations live in the old frontend
    fs: { allow: [path("."), path("../frontend/app/lang/messages")] },
  },
  // The backend gives files in _nuxt/ a long cache lifetime
  build: { assetsDir: "_nuxt" },
  test: { environment: "jsdom", setupFiles: "src/test/setup.js" },
});
