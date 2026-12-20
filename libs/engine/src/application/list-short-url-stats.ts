// Use case: every short URL with its visit statistics, for the stats page.

import type { ShortUrl } from "../domain/short-url";
import type { ShortUrlRepository } from "./ports";

export class ListShortUrlStats {
  private readonly repository: ShortUrlRepository;

  constructor(repository: ShortUrlRepository) {
    this.repository = repository;
  }

  // Returns all short URLs, newest first.
  execute(): Promise<ShortUrl[]> {
    return this.repository.list();
  }
}
