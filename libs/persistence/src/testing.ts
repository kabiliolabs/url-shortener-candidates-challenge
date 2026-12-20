// Test helper: a throwaway SQLite database with every committed migration applied.

import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const MIGRATIONS = new URL("../prisma/migrations/", import.meta.url);

// Creates the database file and returns its DATABASE_URL plus a function that deletes it.
export function createTestDatabase(): { url: string; remove: () => void } {
  const dir = mkdtempSync(join(tmpdir(), "short-url-test-"));
  const file = join(dir, "test.db");
  applyMigrations(file);
  return {
    url: `file:${file}`,
    remove: () => rmSync(dir, { recursive: true, force: true }),
  };
}

// Runs every migration's SQL in order, as `prisma migrate deploy` would.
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
