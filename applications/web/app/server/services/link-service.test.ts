import { describe, expect, it } from "vitest";
import { DuplicateCodeError } from "@url-shortener/engine";
import type { CreateLinkInput, LinkRepository, ShortLink } from "@url-shortener/engine";
import { LinkService, MAX_CODE_ATTEMPTS } from "./link-service.server";

/**
 * Fake repository with failure injection: throws DuplicateCodeError for the
 * first N create() calls, then behaves like a real store.
 */
class FakeRepository implements LinkRepository {
  store = new Map<string, ShortLink>();
  failedAttempts = 0;

  constructor(private readonly duplicateFailures: number) {}

  async create(input: CreateLinkInput): Promise<ShortLink> {
    if (this.failedAttempts < this.duplicateFailures) {
      this.failedAttempts++;
      throw new DuplicateCodeError(input.code);
    }
    this.failedAttempts++;
    const link: ShortLink = {
      ...input,
      clicks: 0,
      lastClickedAt: null,
      createdAt: new Date(),
    };
    this.store.set(link.code, link);
    return link;
  }

  async findByCode(code: string): Promise<ShortLink | null> {
    return this.store.get(code) ?? null;
  }

  async incrementClicks(code: string, clickedAt: Date): Promise<ShortLink | null> {
    const current = this.store.get(code);
    if (!current) return null;
    const updated = { ...current, clicks: current.clicks + 1, lastClickedAt: clickedAt };
    this.store.set(code, updated);
    return updated;
  }

  async list(limit: number): Promise<ShortLink[]> {
    return [...this.store.values()].slice(0, limit);
  }

  async stats() {
    let totalClicks = 0;
    for (const link of this.store.values()) totalClicks += link.clicks;
    return { totalLinks: this.store.size, totalClicks };
  }
}

describe("LinkService.createShortLink", () => {
  it("creates a link on the first attempt", async () => {
    const repo = new FakeRepository(0);
    const service = new LinkService(repo);

    const link = await service.createShortLink("https://example.com");

    expect(link.url).toBe("https://example.com");
    expect(link.code).toMatch(/^[A-Za-z0-9]{7}$/);
    expect(repo.failedAttempts).toBe(1);
  });

  it("retries with a fresh code when the repository reports a duplicate", async () => {
    const repo = new FakeRepository(2);
    const service = new LinkService(repo);

    const link = await service.createShortLink("https://example.com");

    expect(link.url).toBe("https://example.com");
    expect(repo.failedAttempts).toBe(3);
  });

  it("gives up with a controlled error after the bounded retries", async () => {
    const repo = new FakeRepository(MAX_CODE_ATTEMPTS);
    const service = new LinkService(repo);

    await expect(service.createShortLink("https://example.com")).rejects.toThrow(
      /unique short code/,
    );
    expect(repo.failedAttempts).toBe(MAX_CODE_ATTEMPTS);
  });
});

describe("LinkService.resolveAndTrack", () => {
  it("returns null for unknown codes without touching the store", async () => {
    const repo = new FakeRepository(0);
    const service = new LinkService(repo);

    expect(await service.resolveAndTrack("abc1234")).toBeNull();
  });

  it("increments clicks atomically for known codes", async () => {
    const repo = new FakeRepository(0);
    const service = new LinkService(repo);
    const created = await service.createShortLink("https://example.com");

    const first = await service.resolveAndTrack(created.code);
    const second = await service.resolveAndTrack(created.code);

    expect(first?.clicks).toBe(1);
    expect(second?.clicks).toBe(2);
    expect(second?.lastClickedAt).toBeInstanceOf(Date);
  });
});

describe("LinkService.listLinks", () => {
  it("delegates to the repository with the requested limit", async () => {
    const repo = new FakeRepository(0);
    const service = new LinkService(repo);

    await service.createShortLink("https://one.com");
    await service.createShortLink("https://two.com");

    const links = await service.listLinks(1);
    expect(links).toHaveLength(1);
  });
});

describe("LinkService.getStats", () => {
  it("aggregates totals from the repository", async () => {
    const repo = new FakeRepository(0);
    const service = new LinkService(repo);

    const created = await service.createShortLink("https://one.com");
    await service.resolveAndTrack(created.code);

    expect(await service.getStats()).toEqual({ totalLinks: 1, totalClicks: 1 });
  });
});
