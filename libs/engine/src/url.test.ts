import { describe, expect, it } from "vitest";
import { urlSchema } from "./url";

describe("urlSchema", () => {
  it("accepts http and https URLs", () => {
    expect(urlSchema.safeParse("https://example.com").success).toBe(true);
    expect(urlSchema.safeParse("http://localhost:3000/path?q=1#frag").success).toBe(true);
  });

  it("trims surrounding whitespace", () => {
    const result = urlSchema.safeParse("  https://example.com  ");
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toBe("https://example.com");
    }
  });

  it("rejects missing, empty or whitespace-only values", () => {
    for (const invalid of ["", "   ", null, undefined]) {
      expect(urlSchema.safeParse(invalid).success).toBe(false);
    }
  });

  it("rejects non-http(s) schemes that could be abused", () => {
    for (const invalid of [
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "file:///etc/passwd",
      "ftp://example.com/file",
      "mailto:someone@example.com",
    ]) {
      expect(urlSchema.safeParse(invalid).success, `expected "${invalid}" to fail`).toBe(false);
    }
  });

  it("rejects URLs with embedded credentials", () => {
    expect(urlSchema.safeParse("https://user:pass@example.com").success).toBe(false);
    expect(urlSchema.safeParse("https://user@example.com").success).toBe(false);
  });

  it("rejects values without a valid host", () => {
    for (const invalid of ["https://", "not a url", "example.com", "https://.com"]) {
      expect(urlSchema.safeParse(invalid).success, `expected "${invalid}" to fail`).toBe(false);
    }
  });

  it("rejects URLs longer than 2048 characters", () => {
    const long = `https://example.com/${"a".repeat(2100)}`;
    expect(urlSchema.safeParse(long).success).toBe(false);
  });
});
