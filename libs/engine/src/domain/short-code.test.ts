// Behaviour of short codes: which codes are valid, and what the generator produces.

import { afterEach, describe, expect, it, vi } from "vitest";
import { InvalidShortCodeError } from "./errors";
import { generateShortCode, ShortCode } from "./short-code";

describe("ShortCode", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("accepts a 7-character base62 code", () => {
    // Arrange
    const raw = "aZ09xY7";

    // Act
    const code = ShortCode.create(raw);

    // Assert
    expect(code.value).toBe("aZ09xY7");
  });

  it.each(["", "abc", "abcdefgh"])(
    "rejects codes of the wrong length: %j",
    (raw) => {
      // Arrange
      const create = () => ShortCode.create(raw);

      // Act + Assert
      expect(create).toThrow(InvalidShortCodeError);
    },
  );

  it.each(["abc-123", "abc 123", "ábcdefg", "abc/123"])(
    "rejects codes with characters outside base62: %j",
    (raw) => {
      // Arrange
      const create = () => ShortCode.create(raw);

      // Act + Assert
      expect(create).toThrow(InvalidShortCodeError);
    },
  );

  it("generates distinct, valid short codes", () => {
    // Arrange
    const samples = 1_000;

    // Act
    const codes = Array.from({ length: samples }, generateShortCode);

    // Assert
    for (const code of codes) {
      expect(() => ShortCode.create(code)).not.toThrow();
    }
    expect(new Set(codes).size).toBe(samples);
  });

  it("skips random bytes that would favour some characters", () => {
    // Arrange
    const bytes = [255, 248, 0, 1, 2, 3, 4, 5, 6];
    vi.spyOn(crypto, "getRandomValues").mockImplementation((array) => {
      (array as Uint8Array)[0] = bytes.shift()!;
      return array;
    });

    // Act
    const code = generateShortCode();

    // Assert
    expect(code).toBe("0123456");
  });
});
