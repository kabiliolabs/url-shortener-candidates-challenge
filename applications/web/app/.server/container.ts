import {
  generateShortCode,
  ListShortUrlStats,
  ResolveShortUrl,
  ShortenUrl,
} from "@url-shortener/engine";
import {
  getPrismaClient,
  PrismaShortUrlRepository,
} from "@url-shortener/persistence";

let container: ReturnType<typeof createContainer> | undefined;

// Returns the use cases, building them on first use so DATABASE_URL can be set first (tests do).
export function useCases() {
  container ??= createContainer();
  return container;
}

// Wires one repository into every use case.
function createContainer() {
  const repository = new PrismaShortUrlRepository(getPrismaClient());
  return {
    shortenUrl: new ShortenUrl(repository, generateShortCode),
    resolveShortUrl: new ResolveShortUrl(repository),
    listShortUrlStats: new ListShortUrlStats(repository),
  };
}
