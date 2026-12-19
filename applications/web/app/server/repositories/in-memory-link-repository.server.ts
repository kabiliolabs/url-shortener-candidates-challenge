import { DuplicateCodeError } from "@url-shortener/engine";
import type {
  CreateLinkInput,
  LinkRepository,
  LinkStats,
  ShortLink,
} from "@url-shortener/engine";

const store = new Map<string, ShortLink>();

/**
 * In-memory implementation of the LinkRepository port.
 *
 * Used as the test double for unit-testing the service layer: it exercises
 * the exact port contract (including DuplicateCodeError) with zero
 * infrastructure. Production code uses PrismaLinkRepository; the fact that
 * both plug into the same port is the proof of the abstraction.
 */
export class InMemoryLinkRepository implements LinkRepository {
  async create(input: CreateLinkInput): Promise<ShortLink> {
    if (store.has(input.code)) {
      throw new DuplicateCodeError(input.code);
    }
    const link: ShortLink = {
      code: input.code,
      url: input.url,
      clicks: 0,
      lastClickedAt: null,
      createdAt: new Date(),
    };
    store.set(link.code, link);
    return link;
  }

  async findByCode(code: string): Promise<ShortLink | null> {
    return store.get(code) ?? null;
  }

  async incrementClicks(code: string, clickedAt: Date): Promise<ShortLink | null> {
    const current = store.get(code);
    if (!current) {
      return null;
    }
    const updated: ShortLink = {
      ...current,
      clicks: current.clicks + 1,
      lastClickedAt: clickedAt,
    };
    store.set(code, updated);
    return updated;
  }

  async list(limit: number): Promise<ShortLink[]> {
    return [...store.values()]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }

  async stats(): Promise<LinkStats> {
    let totalClicks = 0;
    for (const link of store.values()) {
      totalClicks += link.clicks;
    }
    return { totalLinks: store.size, totalClicks };
  }
}
