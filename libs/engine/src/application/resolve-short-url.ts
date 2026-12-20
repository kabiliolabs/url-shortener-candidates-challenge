import { ShortUrlNotFoundError } from "../domain/errors";
import { ShortCode } from "../domain/short-code";
import type { ShortUrl } from "../domain/short-url";
import type { ShortUrlRepository } from "./ports";

export class ResolveShortUrl {
  private readonly repository: ShortUrlRepository;

  constructor(repository: ShortUrlRepository) {
    this.repository = repository;
  }

  // Returns the short URL, counting the visit unless the caller says it shouldn't count (e.g. a bot).
  async execute({
    code,
    countVisit,
  }: {
    code: string;
    countVisit: boolean;
  }): Promise<ShortUrl> {
    const shortCode = ShortCode.create(code);
    const shortUrl = countVisit
      ? await this.repository.recordVisit(shortCode, new Date())
      : await this.repository.findByCode(shortCode);

    if (!shortUrl) throw new ShortUrlNotFoundError(code);
    return shortUrl;
  }
}
