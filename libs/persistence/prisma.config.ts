// Prisma CLI config: schema location and DATABASE_URL, read from the root .env when the shell has none.
import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// The CLI runs from libs/persistence, so the root .env is two levels up
if (existsSync("../../.env")) process.loadEnvFile("../../.env");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
