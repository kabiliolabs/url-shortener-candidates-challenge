// Short code value object and its generator: 7 base62 characters, about 3.5 trillion possible codes.

import { InvalidShortCodeError } from "./errors";

const ALPHABET =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const LENGTH = 7;
// 248 is the largest multiple of 62 below 256
const UNBIASED_BYTE_LIMIT = 248;

export class ShortCode {
  readonly value: string;

  private constructor(value: string) {
    this.value = value;
  }

  static create(raw: string): ShortCode {
    if (!/^[0-9A-Za-z]{7}$/.test(raw)) throw new InvalidShortCodeError(raw);
    return new ShortCode(raw);
  }
}

// Builds a random code from the platform's cryptographic random source.
export function generateShortCode(): string {
  let code = "";
  while (code.length < LENGTH) {
    const [byte] = crypto.getRandomValues(new Uint8Array(1));
    if (byte < UNBIASED_BYTE_LIMIT)
      code += ALPHABET.charAt(byte % ALPHABET.length);
  }
  return code;
}
