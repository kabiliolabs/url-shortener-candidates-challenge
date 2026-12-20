// Behaviour of shortening a URL: unique codes even when the generator collides, and nothing stored on bad input.

import { describe, expect, it } from "vitest";
import { InvalidUrlError, ShortCodeGenerationError } from "../domain/errors";
import { ShortCode } from "../domain/short-code";
import { InMemoryShortUrlRepository } from "../testing/in-memory-short-url-repository";
import type { ShortUrlRepository } from "./ports";
import { ShortenUrl } from "./shorten-url";

const OWN_HOST = "sho.rt";

describe("ShortenUrl", () => {
  it("two shortened URLs keep their own targets when the generator repeats a code", async () => {
    // Arrange
    const repository = new InMemoryShortUrlRepository();
    const codes = ["aaaaaaa", "aaaaaaa", "bbbbbbb"];
    const shortenUrl = new ShortenUrl(repository, () => codes.shift()!);

    // Act
    const first = await shortenUrl.execute({ url: "https://first.example/", ownHost: OWN_HOST });
    const second = await shortenUrl.execute({ url: "https://second.example/", ownHost: OWN_HOST });

    // Assert
    expect(first.code).toBe("aaaaaaa");
    expect(second.code).toBe("bbbbbbb");
    expect((await repository.findByCode(ShortCode.create("aaaaaaa")))?.url).toBe("https://first.example/");
    expect((await repository.findByCode(ShortCode.create("bbbbbbb")))?.url).toBe("https://second.example/");
  });

  it("gives up with a clear error after 5 taken codes in a row", async () => {
    // Arrange
    const repository = new InMemoryShortUrlRepository();
    let generated = 0;
    const alwaysSameCode = () => {
      generated++;
      return "aaaaaaa";
    };
    const shortenUrl = new ShortenUrl(repository, alwaysSameCode);
    await shortenUrl.execute({ url: "https://first.example/", ownHost: OWN_HOST });
    generated = 0;

    // Act
    const attempt = shortenUrl.execute({ url: "https://second.example/", ownHost: OWN_HOST });

    // Assert
    await expect(attempt).rejects.toThrow(ShortCodeGenerationError);
    expect(generated).toBe(5);
  });

  it("starts a new short URL with no clicks and the normalized target", async () => {
    // Arrange
    const shortenUrl = new ShortenUrl(new InMemoryShortUrlRepository(), () => "aaaaaaa");

    // Act
    const shortUrl = await shortenUrl.execute({ url: "  https://Example.com  ", ownHost: OWN_HOST });

    // Assert
    expect(shortUrl).toMatchObject({ code: "aaaaaaa", url: "https://example.com/", clicks: 0, lastClickedAt: null });
    expect(shortUrl.createdAt).toBeInstanceOf(Date);
  });

  it("stores nothing when the URL is invalid", async () => {
    // Arrange
    const repository = new InMemoryShortUrlRepository();
    const shortenUrl = new ShortenUrl(repository, () => "aaaaaaa");

    // Act
    const attempt = shortenUrl.execute({ url: "javascript:alert(1)", ownHost: OWN_HOST });

    // Assert
    await expect(attempt).rejects.toThrow(InvalidUrlError);
    expect(await repository.list()).toEqual([]);
  });

  it("does not retry when storage fails for a reason other than a taken code", async () => {
    // Arrange
    let generated = 0;
    const brokenRepository = {
      save: async () => {
        throw new Error("disk full");
      },
    } as unknown as ShortUrlRepository;
    const shortenUrl = new ShortenUrl(brokenRepository, () => {
      generated++;
      return "aaaaaaa";
    });

    // Act
    const attempt = shortenUrl.execute({ url: "https://example.com/", ownHost: OWN_HOST });

    // Assert
    await expect(attempt).rejects.toThrow("disk full");
    expect(generated).toBe(1);
  });
});
