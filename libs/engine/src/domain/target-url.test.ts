// Behaviour of target URLs: what users may shorten and the messages they see when they can't.

import { describe, expect, it } from "vitest";
import { InvalidUrlError } from "./errors";
import { TargetUrl } from "./target-url";

const OWN_HOST = "sho.rt";

describe("TargetUrl", () => {
  it.each(["https://example.com/path?q=1", "http://example.com"])(
    "accepts %s",
    (raw) => {
      // Arrange
      const input = raw;

      // Act
      const url = TargetUrl.create(input, OWN_HOST);

      // Assert
      expect(url.value).toBe(new URL(raw).href);
    },
  );

  it("trims surrounding whitespace", () => {
    // Arrange
    const input = "  https://example.com/  ";

    // Act
    const url = TargetUrl.create(input, OWN_HOST);

    // Assert
    expect(url.value).toBe("https://example.com/");
  });

  it.each(["", "   ", undefined, null])(
    "asks for a URL when the input is empty: %j",
    (raw) => {
      // Arrange
      const create = () => TargetUrl.create(raw, OWN_HOST);

      // Act + Assert
      expect(create).toThrow(new InvalidUrlError("Enter a URL to shorten."));
    },
  );

  it.each(["not a url", "example.com"])(
    "rejects text that is not a full URL: %j",
    (raw) => {
      // Arrange
      const create = () => TargetUrl.create(raw, OWN_HOST);

      // Act + Assert
      expect(create).toThrow(/doesn't look like a valid URL/);
    },
  );

  it.each([
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "ftp://example.com/file",
    "mailto:someone@example.com",
  ])("rejects URLs that are not http or https: %s", (raw) => {
    // Arrange
    const create = () => TargetUrl.create(raw, OWN_HOST);

    // Act + Assert
    expect(create).toThrow(/Only http and https links/);
  });

  it("rejects URLs longer than 2048 characters", () => {
    // Arrange
    const raw = `https://example.com/${"a".repeat(2048)}`;

    // Act + Assert
    expect(() => TargetUrl.create(raw, OWN_HOST)).toThrow(/too long/);
  });

  it("rejects links to our own host so short links can't loop", () => {
    // Arrange
    const raw = "https://SHO.RT/s/aZ09xY7";

    // Act + Assert
    expect(() => TargetUrl.create(raw, OWN_HOST)).toThrow(
      /can't be shortened again/,
    );
  });
});
