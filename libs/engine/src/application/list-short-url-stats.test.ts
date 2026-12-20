// Behaviour of the stats listing: every link with the clicks it has received.

import { describe, expect, it } from "vitest";
import { InMemoryShortUrlRepository } from "../testing/in-memory-short-url-repository";
import { ListShortUrlStats } from "./list-short-url-stats";
import { ResolveShortUrl } from "./resolve-short-url";
import { ShortenUrl } from "./shorten-url";

describe("ListShortUrlStats", () => {
  it("lists every link with the clicks it has received", async () => {
    // Arrange
    const repository = new InMemoryShortUrlRepository();
    const codes = ["aaaaaaa", "bbbbbbb"];
    const shortenUrl = new ShortenUrl(repository, () => codes.shift()!);
    const resolveShortUrl = new ResolveShortUrl(repository);
    await shortenUrl.execute({ url: "https://first.example/", ownHost: "sho.rt" });
    await shortenUrl.execute({ url: "https://second.example/", ownHost: "sho.rt" });
    await resolveShortUrl.execute({ code: "aaaaaaa", countVisit: true });
    await resolveShortUrl.execute({ code: "aaaaaaa", countVisit: true });

    // Act
    const stats = await new ListShortUrlStats(repository).execute();

    // Assert
    const clicksByCode = Object.fromEntries(stats.map((shortUrl) => [shortUrl.code, shortUrl.clicks]));
    expect(clicksByCode).toEqual({ aaaaaaa: 2, bbbbbbb: 0 });
  });
});
