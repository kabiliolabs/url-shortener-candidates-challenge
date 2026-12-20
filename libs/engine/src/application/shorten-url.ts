// Use case: turn a user-supplied URL into a stored short URL with a code no other link uses.

import { CodeTakenError, ShortCodeGenerationError } from "../domain/errors";
import type { ShortUrl } from "../domain/short-url";
import { TargetUrl } from "../domain/target-url";
import type { CodeGenerator, ShortUrlRepository } from "./ports";

const MAX_ATTEMPTS = 5;

export class ShortenUrl {
  private readonly repository: ShortUrlRepository;
  private readonly generateCode: CodeGenerator;

  constructor(repository: ShortUrlRepository, generateCode: CodeGenerator) {
    this.repository = repository;
    this.generateCode = generateCode;
  }

  // Validates the URL, then inserts with a fresh code, retrying only when the code is taken.
  async execute({
    url,
    ownHost,
  }: {
    url: unknown;
    ownHost: string;
  }): Promise<ShortUrl> {
    const target = TargetUrl.create(url, ownHost);

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const shortUrl: ShortUrl = {
        code: this.generateCode(),
        url: target.value,
        clicks: 0,
        lastClickedAt: null,
        createdAt: new Date(),
      };
      try {
        await this.repository.save(shortUrl);
        return shortUrl;
      } catch (error) {
        if (!(error instanceof CodeTakenError)) throw error;
      }
    }
    throw new ShortCodeGenerationError(MAX_ATTEMPTS);
  }
}
