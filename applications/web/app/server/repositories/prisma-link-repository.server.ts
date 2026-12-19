import { Prisma } from "@prisma/client";
import type { PrismaClient } from "@prisma/client";
import { DuplicateCodeError } from "@url-shortener/engine";
import type {
  CreateLinkInput,
  LinkRepository,
  LinkStats,
  ShortLink,
} from "@url-shortener/engine";

/**
 * Prisma implementation of the LinkRepository port.
 *
 * Maps infrastructure failures to domain vocabulary so the service layer
 * never sees Prisma error codes:
 * - P2002 (unique constraint) → DuplicateCodeError (triggers code retry)
 * - P2025 (record not found)  → null (same contract as a normal miss)
 */
export class PrismaLinkRepository implements LinkRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: CreateLinkInput): Promise<ShortLink> {
    try {
      return await this.prisma.link.create({ data: input });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new DuplicateCodeError(input.code);
      }
      throw error;
    }
  }

  async findByCode(code: string): Promise<ShortLink | null> {
    return this.prisma.link.findUnique({ where: { code } });
  }

  /**
   * Atomic click tracking: a single UPDATE with increment avoids the
   * read-modify-write race of fetching and writing clicks back.
   */
  async incrementClicks(code: string, clickedAt: Date): Promise<ShortLink | null> {
    try {
      return await this.prisma.link.update({
        where: { code },
        data: { clicks: { increment: 1 }, lastClickedAt: clickedAt },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2025"
      ) {
        return null;
      }
      throw error;
    }
  }

  async list(limit: number): Promise<ShortLink[]> {
    return this.prisma.link.findMany({
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }

  async stats(): Promise<LinkStats> {
    const [totalLinks, aggregate] = await Promise.all([
      this.prisma.link.count(),
      this.prisma.link.aggregate({ _sum: { clicks: true } }),
    ]);
    return { totalLinks, totalClicks: aggregate._sum.clicks ?? 0 };
  }
}
