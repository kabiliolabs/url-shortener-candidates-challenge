import {
  DuplicateCodeError,
  generateShortCode,
  SHORT_CODE_LENGTH,
} from "@url-shortener/engine";
import type { LinkRepository, LinkStats, ShortLink } from "@url-shortener/engine";

export const MAX_CODE_ATTEMPTS = 5;

/**
 * Application use cases for short links.
 *
 * Depends only on the LinkRepository port (constructor injection), never on
 * Prisma or on the web framework. Routes stay thin: parse input, call a use
 * case, map the result to a response.
 */
export class LinkService {
  constructor(private readonly repository: LinkRepository) {}

  /**
   * Creates a short link, retrying with a fresh code on collision.
   *
   * Collisions are detected by the repository (unique constraint), which is
   * the only authoritative source of uniqueness; the generator just makes
   * them rare (62^7 ≈ 3.5e12 codes). Retries are bounded so the caller can
   * surface a controlled error instead of looping forever.
   */
  async createShortLink(url: string): Promise<ShortLink> {
    for (let attempt = 1; attempt <= MAX_CODE_ATTEMPTS; attempt++) {
      const code = generateShortCode({ length: SHORT_CODE_LENGTH });
      try {
        return await this.repository.create({ code, url });
      } catch (error) {
        if (!(error instanceof DuplicateCodeError)) {
          throw error;
        }
      }
    }
    throw new Error("Could not generate a unique short code, please try again");
  }

  /** Resolves a code and atomically records a click; null when unknown. */
  async resolveAndTrack(code: string): Promise<ShortLink | null> {
    const link = await this.repository.findByCode(code);
    if (!link) {
      return null;
    }
    return this.repository.incrementClicks(code, new Date());
  }

  listLinks(limit = 100): Promise<ShortLink[]> {
    return this.repository.list(limit);
  }

  getStats(): Promise<LinkStats> {
    return this.repository.stats();
  }
}
