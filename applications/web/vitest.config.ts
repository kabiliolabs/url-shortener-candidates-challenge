import { defineConfig } from "vitest/config";

// Separate from vite.config.ts so Vitest does not load the React Router
// plugin; these are pure node tests (service + repository).
export default defineConfig({
  test: {
    environment: "node",
  },
});
