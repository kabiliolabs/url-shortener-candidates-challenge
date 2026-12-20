// Test config for route modules: the "~/" alias only, without the React Router plugin, which expects a dev server.

import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: { dir: "app" },
});
