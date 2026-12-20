// In-memory ShortUrlRepository for tests: same contract as the Prisma adapter, no database.

import type { ShortUrlRepository } from "../application/ports";
import { CodeTakenError } from "../domain/errors";
import type { ShortCode } from "../domain/short-code";
import type { ShortUrl } from "../domain/short-url";

export class InMemoryShortUrlRepository implements ShortUrlRepository {
  private readonly shortUrls = new Map<string, ShortUrl>();

  // Stores the short URL unless its code is already taken.
  async save(shortUrl: ShortUrl): Promise<void> {
    if (this.shortUrls.has(shortUrl.code)) throw new CodeTakenError(shortUrl.code);
    this.shortUrls.set(shortUrl.code, shortUrl);
  }

  // Looks a short URL up by its code.
  async findByCode(code: ShortCode): Promise<ShortUrl | null> {
    return this.shortUrls.get(code.value) ?? null;
  }

  // Adds a click and stamps the time; JavaScript runs this without interruption, so it is atomic here.
  async recordVisit(code: ShortCode, at: Date): Promise<ShortUrl | null> {
    const shortUrl = this.shortUrls.get(code.value);
    if (!shortUrl) return null;

    const visited = { ...shortUrl, clicks: shortUrl.clicks + 1, lastClickedAt: at };
    this.shortUrls.set(code.value, visited);
    return visited;
  }

  // Returns every short URL, newest first.
  async list(): Promise<ShortUrl[]> {
    return [...this.shortUrls.values()].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
}
