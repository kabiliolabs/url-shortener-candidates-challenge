// Shared Prisma client over SQLite, created on first use so DATABASE_URL can be set after import (tests).
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "./generated/prisma/client";

let client: PrismaClient | undefined;

/** Returns the shared client, creating it from DATABASE_URL on the first call. */
export function getPrismaClient(): PrismaClient {
  client ??= new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url: readDatabaseUrl() }),
  });
  return client;
}

/** Reads DATABASE_URL, falling back to the root .env because Vite does not load it into process.env. */
function readDatabaseUrl(): string {
  const rootEnv = fileURLToPath(new URL("../../../.env", import.meta.url));
  if (!process.env.DATABASE_URL && existsSync(rootEnv))
    process.loadEnvFile(rootEnv);
  const url = process.env.DATABASE_URL;
  if (!url)
    throw new Error(
      "DATABASE_URL is not set. Add it to the root .env (see .env.example) or the environment.",
    );
  return url;
}
