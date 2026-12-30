import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const path = relative => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3001,
    // Mealie's translations live in the old frontend
    fs: { allow: [path("."), path("../frontend/app/lang/messages")] },
  },
  // The backend gives files in _nuxt/ a long cache lifetime
  build: { assetsDir: "_nuxt" },
});
