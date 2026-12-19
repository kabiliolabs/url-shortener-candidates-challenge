import { describe, expect, it } from "vitest";
import {
  generateShortCode,
  codeSchema,
  SHORT_CODE_ALPHABET,
  SHORT_CODE_LENGTH,
  RESERVED_CODES,
} from "./short-code";

function seededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

describe("generateShortCode", () => {
  it("generates codes of the default length using only the alphabet", () => {
    const code = generateShortCode();
    expect(code).toHaveLength(SHORT_CODE_LENGTH);
    for (const char of code) {
      expect(SHORT_CODE_ALPHABET).toContain(char);
    }
  });

  it("is deterministic when an rng is injected", () => {
    const a = generateShortCode({ rng: seededRng(42) });
    const b = generateShortCode({ rng: seededRng(42) });
    expect(a).toBe(b);
  });

  it("supports a custom length", () => {
    const code = generateShortCode({ length: 4, rng: seededRng(7) });
    expect(code).toHaveLength(4);
  });

  it("produces different codes for different rng outputs", () => {
    const first = generateShortCode({ length: 7, rng: seededRng(1) });
    const second = generateShortCode({ length: 7, rng: seededRng(2) });
    expect(first).not.toBe(second);
  });
});

describe("codeSchema", () => {
  it("accepts alphanumeric codes between 4 and 16 characters", () => {
    expect(codeSchema.safeParse("a1B2").success).toBe(true);
    expect(codeSchema.safeParse("abcdEFGH1234xyz9").success).toBe(true);
  });

  it("rejects codes outside the character set or length bounds", () => {
    for (const invalid of ["abc", "a".repeat(17), "with space", "dash-es", "under_score", "p€rcent"]) {
      expect(codeSchema.safeParse(invalid).success, `expected "${invalid}" to fail`).toBe(false);
    }
  });

  it("reserves a short list of codes that must never be generated", () => {
    for (const reserved of RESERVED_CODES) {
      expect(generateShortCode()).not.toBe(reserved);
      expect(reserved.length).toBeLessThan(SHORT_CODE_LENGTH);
    }
  });
});
