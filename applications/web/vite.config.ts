import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  envDir: "../..",
  plugins: [tailwindcss(), reactRouter(), tsconfigPaths()],
  ssr: {
    noExternal: ["@url-shortener/engine"],
    // Keep the generated Prisma client out of the server bundle: it resolves
    // from node_modules at runtime (present in the Docker production stage).
    external: ["@prisma/client"],
  },
  optimizeDeps: {
    include: ["@url-shortener/engine"],
  },
});
