// Runs the engine's repository contract against Prisma, on a throwaway SQLite file per test.

import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { shortUrlRepositoryContract } from "@url-shortener/engine/testing";
import { afterAll } from "vitest";
import { PrismaClient } from "./generated/prisma/client";
import { PrismaShortUrlRepository } from "./prisma-short-url-repository";

const MIGRATIONS = new URL("../prisma/migrations/", import.meta.url);
const clients: PrismaClient[] = [];
const tempDirs: string[] = [];

shortUrlRepositoryContract("PrismaShortUrlRepository", () => {
  const dir = mkdtempSync(join(tmpdir(), "short-url-test-"));
  tempDirs.push(dir);
  const file = join(dir, "test.db");
  applyMigrations(file);

  const client = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: `file:${file}` }) });
  clients.push(client);
  return new PrismaShortUrlRepository(client);
});

afterAll(async () => {
  await Promise.all(clients.map((client) => client.$disconnect()));
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

// Runs every migration's SQL in order, as `prisma migrate deploy` would, without needing the Prisma CLI.
function applyMigrations(file: string) {
  const db = new DatabaseSync(file);
  const migrations = readdirSync(MIGRATIONS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  for (const name of migrations) {
    db.exec(readFileSync(new URL(`${name}/migration.sql`, MIGRATIONS), "utf8"));
  }
  db.close();
}
