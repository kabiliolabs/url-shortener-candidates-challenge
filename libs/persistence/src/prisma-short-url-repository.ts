// Prisma adapter for the engine's ShortUrlRepository port: SQLite storage that honours the shared contract.

import {
  CodeTakenError,
  type ShortCode,
  type ShortUrl,
  type ShortUrlRepository,
} from "@url-shortener/engine";
import { Prisma, type PrismaClient } from "./generated/prisma/client";

// Prisma error codes: unique constraint failed, and record to update not found.
const UNIQUE_VIOLATION = "P2002";
const RECORD_NOT_FOUND = "P2025";

export class PrismaShortUrlRepository implements ShortUrlRepository {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  // Inserts the short URL; a duplicate code becomes CodeTakenError so no Prisma error leaks into the use cases.
  async save(shortUrl: ShortUrl): Promise<void> {
    try {
      await this.prisma.shortUrl.create({ data: shortUrl });
    } catch (error) {
      if (isPrismaError(error, UNIQUE_VIOLATION)) throw new CodeTakenError(shortUrl.code);
      throw error;
    }
  }

  // Looks a short URL up by its code.
  findByCode(code: ShortCode): Promise<ShortUrl | null> {
    return this.prisma.shortUrl.findUnique({ where: { code: code.value } });
  }

  // One UPDATE that adds to the stored count, so simultaneous visits are never lost.
  async recordVisit(code: ShortCode, at: Date): Promise<ShortUrl | null> {
    try {
      return await this.prisma.shortUrl.update({
        where: { code: code.value },
        data: { clicks: { increment: 1 }, lastClickedAt: at },
      });
    } catch (error) {
      if (isPrismaError(error, RECORD_NOT_FOUND)) return null;
      throw error;
    }
  }

  // Returns every short URL, newest first.
  list(): Promise<ShortUrl[]> {
    return this.prisma.shortUrl.findMany({ orderBy: { createdAt: "desc" } });
  }
}

// Tells whether an error is a known Prisma error with the given code.
function isPrismaError(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}
