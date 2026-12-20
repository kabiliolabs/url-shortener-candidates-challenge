// Runs the engine's repository contract against Prisma, on a throwaway SQLite file per test.

import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { shortUrlRepositoryContract } from "@url-shortener/engine/testing";
import { afterAll } from "vitest";
import { PrismaClient } from "./generated/prisma/client";
import { PrismaShortUrlRepository } from "./prisma-short-url-repository";
import { createTestDatabase } from "./testing";

const clients: PrismaClient[] = [];
const removals: (() => void)[] = [];

shortUrlRepositoryContract("PrismaShortUrlRepository", () => {
  const database = createTestDatabase();
  removals.push(database.remove);

  const client = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: database.url }) });
  clients.push(client);
  return new PrismaShortUrlRepository(client);
});

afterAll(async () => {
  await Promise.all(clients.map((client) => client.$disconnect()));
  for (const remove of removals) remove();
});
