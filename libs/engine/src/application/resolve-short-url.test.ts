// Behaviour of following a short link: find the target, count real visits, reject unknown or malformed codes.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { InvalidShortCodeError, ShortUrlNotFoundError } from "../domain/errors";
import { InMemoryShortUrlRepository } from "../testing/in-memory-short-url-repository";
import { ResolveShortUrl } from "./resolve-short-url";
import { ShortenUrl } from "./shorten-url";

describe("ResolveShortUrl", () => {
  let repository: InMemoryShortUrlRepository;
  let resolveShortUrl: ResolveShortUrl;

  beforeEach(async () => {
    repository = new InMemoryShortUrlRepository();
    resolveShortUrl = new ResolveShortUrl(repository);
    await new ShortenUrl(repository, () => "aaaaaaa").execute({
      url: "https://example.com/",
      ownHost: "sho.rt",
    });
  });

  it.each([
    { countVisit: true, clicks: 1, outcome: "counts the visit" },
    {
      countVisit: false,
      clicks: 0,
      outcome: "leaves the stats alone when the visit should not count",
    },
  ])("returns the target and $outcome", async ({ countVisit, clicks }) => {
    // Arrange
    const code = "aaaaaaa";

    // Act
    const shortUrl = await resolveShortUrl.execute({ code, countVisit });

    // Assert
    expect(shortUrl.url).toBe("https://example.com/");
    expect(shortUrl.clicks).toBe(clicks);
    expect(shortUrl.lastClickedAt instanceof Date).toBe(countVisit);
  });

  it("reports a well-formed but unknown code as not found", async () => {
    // Arrange
    const code = "zzzzzzz";

    // Act
    const attempt = resolveShortUrl.execute({ code, countVisit: true });

    // Assert
    await expect(attempt).rejects.toThrow(ShortUrlNotFoundError);
  });

  it.each(["../../etc/passwd", "", "abc", "aaaaaaaa", "aaa aaa", "aaaaaa'"])(
    "rejects the malformed code %j without touching storage",
    async (code) => {
      // Arrange
      const recordVisit = vi.spyOn(repository, "recordVisit");
      const findByCode = vi.spyOn(repository, "findByCode");

      // Act
      const attempt = resolveShortUrl.execute({ code, countVisit: true });

      // Assert
      await expect(attempt).rejects.toThrow(new InvalidShortCodeError(code));
      expect(recordVisit).not.toHaveBeenCalled();
      expect(findByCode).not.toHaveBeenCalled();
    },
  );
});
