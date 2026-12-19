import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

/**
 * Singleton PrismaClient.
 *
 * In dev, hot reload would otherwise create a new pool of connections on
 * every module reload. The globalThis cache is the documented Prisma
 * pattern for that; in production the client is created once per process.
 */
export const prisma = globalThis.__prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.__prisma = prisma;
}
