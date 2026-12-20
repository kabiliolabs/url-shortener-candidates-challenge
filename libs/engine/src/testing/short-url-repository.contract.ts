// Shared behaviour every ShortUrlRepository must have; each adapter runs this same suite against itself.

import { beforeEach, describe, expect, it } from "vitest";
import type { ShortUrlRepository } from "../application/ports";
import { CodeTakenError } from "../domain/errors";
import { ShortCode } from "../domain/short-code";
import type { ShortUrl } from "../domain/short-url";

// Registers the contract tests for one repository implementation.
export function shortUrlRepositoryContract(
  name: string,
  createRepository: () => ShortUrlRepository | Promise<ShortUrlRepository>,
) {
  describe(`${name} (ShortUrlRepository contract)`, () => {
    let repository: ShortUrlRepository;

    beforeEach(async () => {
      repository = await createRepository();
    });

    it("finds a saved short URL by its code", async () => {
      // Arrange
      const shortUrl = aShortUrl({ code: "aaaaaaa" });
      await repository.save(shortUrl);

      // Act
      const found = await repository.findByCode(ShortCode.create("aaaaaaa"));

      // Assert
      expect(found).toEqual(shortUrl);
    });

    it("returns null for a code that was never saved", async () => {
      // Arrange
      const code = ShortCode.create("zzzzzzz");

      // Act
      const found = await repository.findByCode(code);

      // Assert
      expect(found).toBeNull();
    });

    it("refuses a second short URL with the same code and keeps the first", async () => {
      // Arrange
      await repository.save(
        aShortUrl({ code: "aaaaaaa", url: "https://first.example/" }),
      );

      // Act
      const saveAgain = repository.save(
        aShortUrl({ code: "aaaaaaa", url: "https://second.example/" }),
      );

      // Assert
      await expect(saveAgain).rejects.toThrow(CodeTakenError);
      const kept = await repository.findByCode(ShortCode.create("aaaaaaa"));
      expect(kept?.url).toBe("https://first.example/");
    });

    it("records each visit by adding a click and stamping the latest time", async () => {
      // Arrange
      await repository.save(aShortUrl({ code: "aaaaaaa" }));
      const code = ShortCode.create("aaaaaaa");
      const secondVisit = new Date("2026-03-02T10:00:00Z");

      // Act
      await repository.recordVisit(code, new Date("2026-03-01T10:00:00Z"));
      const visited = await repository.recordVisit(code, secondVisit);

      // Assert
      expect(visited?.clicks).toBe(2);
      expect(visited?.lastClickedAt).toEqual(secondVisit);
      expect(await repository.findByCode(code)).toEqual(visited);
    });

    it("counts simultaneous visits without losing any", async () => {
      // Arrange
      await repository.save(aShortUrl({ code: "aaaaaaa" }));
      const code = ShortCode.create("aaaaaaa");
      const visits = 20;

      // Act
      await Promise.all(Array.from({ length: visits }, () => repository.recordVisit(code, new Date())));

      // Assert
      expect((await repository.findByCode(code))?.clicks).toBe(visits);
    });

    it("returns null when recording a visit for a code that was never saved", async () => {
      // Arrange
      const code = ShortCode.create("zzzzzzz");

      // Act
      const visited = await repository.recordVisit(code, new Date());

      // Assert
      expect(visited).toBeNull();
    });

    it("lists short URLs newest first", async () => {
      // Arrange
      await repository.save(
        aShortUrl({
          code: "older00",
          createdAt: new Date("2026-01-01T00:00:00Z"),
        }),
      );
      await repository.save(
        aShortUrl({
          code: "newer00",
          createdAt: new Date("2026-02-01T00:00:00Z"),
        }),
      );

      // Act
      const listed = await repository.list();

      // Assert
      expect(listed.map((shortUrl) => shortUrl.code)).toEqual([
        "newer00",
        "older00",
      ]);
    });
  });
}

// Builds a valid, never-visited short URL, overriding only what a test cares about.
function aShortUrl(overrides: Partial<ShortUrl> = {}): ShortUrl {
  return {
    code: "aaaaaaa",
    url: "https://example.com/",
    clicks: 0,
    lastClickedAt: null,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    ...overrides,
  };
}
