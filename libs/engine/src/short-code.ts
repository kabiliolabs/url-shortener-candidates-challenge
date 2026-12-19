import { z } from "zod";

export const SHORT_CODE_LENGTH = 7;
export const SHORT_CODE_ALPHABET =
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
export const RESERVED_CODES = new Set(["api", "admin", "health", "stats"]);

export type Rng = () => number;

const defaultRng: Rng = () => {
  const values = new Uint32Array(1);
  globalThis.crypto.getRandomValues(values);
  return values[0] / 2 ** 32;
};

/**
 * Generates a random short code.
 *
 * With the default alphabet (62 chars) and length (7) the code space has
 * 62^7 ≈ 3.5 trillion combinations, so collisions are rare rather than
 * guaranteed (the baseline generator had only 9). Uniqueness is still
 * enforced at the storage layer (unique constraint) and the caller retries
 * on collision: probability is not a guarantee.
 */
export function generateShortCode(
  options: { length?: number; rng?: Rng } = {},
): string {
  const { length = SHORT_CODE_LENGTH, rng = defaultRng } = options;
  let code = "";
  for (let i = 0; i < length; i++) {
    code += SHORT_CODE_ALPHABET[Math.floor(rng() * SHORT_CODE_ALPHABET.length)];
  }
  return code;
}

export const codeSchema = z.string().regex(/^[A-Za-z0-9]{4,16}$/);
