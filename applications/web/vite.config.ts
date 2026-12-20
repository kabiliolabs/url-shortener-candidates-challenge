import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  envDir: "../..",
  plugins: [tailwindcss(), reactRouter(), tsconfigPaths()],
  ssr: {
    noExternal: ["@url-shortener/engine", "@url-shortener/persistence"],
  },
  optimizeDeps: {
    // Pre-bundled at startup: discovering them on first page load re-bundles React mid-session (duplicate React).
    include: ["@url-shortener/engine", "lucide-react", "radix-ui", "class-variance-authority", "cn"],
  },
});
