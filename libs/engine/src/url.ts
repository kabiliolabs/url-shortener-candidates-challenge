import { z } from "zod";

export const MAX_URL_LENGTH = 2048;

const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

/**
 * Pure URL validation for shortening:
 * - only http(s), so short links can never point to executable schemes
 *   (javascript:, data:, file:, ftp: ...);
 * - no embedded credentials (user:pass@) to prevent phishing via short links;
 * - requires a real hostname;
 * - bounded length to keep abuse (and DB growth) under control.
 *
 * No network request is made: this is syntax validation only, which is why
 * it belongs in the pure domain package.
 */
export const urlSchema = z
  .string()
  .trim()
  .min(1, "URL is required")
  .max(MAX_URL_LENGTH, `URL must be at most ${MAX_URL_LENGTH} characters`)
  .refine((value) => {
    let parsed: URL;
    try {
      parsed = new URL(value);
    } catch {
      return false;
    }
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
      return false;
    }
    if (parsed.username !== "" || parsed.password !== "") {
      return false;
    }
    const hasEmptyLabel = parsed.hostname
      .split(".")
      .some((label) => label === "");
    return !hasEmptyLabel;
  }, "Enter a valid http(s) URL without credentials");

export type ValidUrl = z.infer<typeof urlSchema>;
