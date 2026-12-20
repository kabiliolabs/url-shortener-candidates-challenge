import type { ShortCode } from "../domain/short-code";
import type { ShortUrl } from "../domain/short-url";

export interface ShortUrlRepository {
  save(shortUrl: ShortUrl): Promise<void>;
  findByCode(code: ShortCode): Promise<ShortUrl | null>;
  recordVisit(code: ShortCode, at: Date): Promise<ShortUrl | null>;
  list(): Promise<ShortUrl[]>;
}

export type CodeGenerator = () => string;
