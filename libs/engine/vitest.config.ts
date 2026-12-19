import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // tsc --watch can emit compiled copies of test files into dist/;
    // running both would double-count tests.
    exclude: ["dist/**", "node_modules/**"],
  },
});
