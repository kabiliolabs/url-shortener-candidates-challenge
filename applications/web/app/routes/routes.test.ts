// HTTP behaviour of the routes (status codes, redirects, counted visits) against a throwaway database.

import { createTestDatabase } from "@url-shortener/persistence/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as home from "./_index";
import * as shortLink from "./s.$code";
import * as stats from "./urls";

const ORIGIN = "http://sho.rt";
const BROWSER = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const BOT = "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)";

const database = createTestDatabase();

beforeAll(() => {
  process.env.DATABASE_URL = database.url;
});

afterAll(() => {
  database.remove();
});

describe("POST / (shorten)", () => {
  it("returns a short link on this host for a valid URL", async () => {
    // Arrange
    const url = "https://example.com/landing";

    // Act
    const result = await submit(url);

    // Assert
    expect(result).toMatchObject({
      shortUrl: expect.stringMatching(/^http:\/\/sho\.rt\/s\/[0-9A-Za-z]{7}$/),
      targetUrl: "https://example.com/landing",
    });
  });

  it.each([
    { url: undefined, error: "Enter a URL to shorten." },
    { url: "javascript:alert(1)", error: "Only http and https links can be shortened." },
    { url: `${ORIGIN}/s/aaaaaaa`, error: "Links to this shortener can't be shortened again." },
  ])("answers 400 with the reason for $url", async ({ url, error }) => {
    // Arrange
    const input = url;

    // Act
    const result = await submit(input);

    // Assert
    expect(result).toMatchObject({ init: { status: 400 }, data: { error } });
  });

  it("answers 429 with a wait time after 10 shortens from the same client", async () => {
    // Arrange
    for (let i = 0; i < 10; i++) await submit(`https://example.com/${i}`, "203.0.113.7");

    // Act
    const result = await submit("https://example.com/one-too-many", "203.0.113.7");

    // Assert
    expect(result).toMatchObject({ init: { status: 429, headers: { "Retry-After": expect.any(String) } } });
  });
});

describe("GET /s/:code (redirect)", () => {
  it.each([
    { visitor: "a browser", userAgent: BROWSER, clicks: 1 },
    { visitor: "a link-preview bot", userAgent: BOT, clicks: 0 },
  ])("redirects $visitor with a 302 and records $clicks click(s)", async ({ userAgent, clicks }) => {
    // Arrange
    const code = await shortenAndGetCode("https://example.com/landing");

    // Act
    const response = await visit(code, userAgent);

    // Assert
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("https://example.com/landing");
    expect(await clicksFor(code)).toBe(clicks);
  });

  it.each(["zzzzzzz", "../../etc/passwd"])("answers 404 for the unknown or malformed code %j", async (code) => {
    // Arrange
    const userAgent = BROWSER;

    // Act
    const attempt = visit(code, userAgent);

    // Assert
    await expect(attempt).rejects.toMatchObject({ init: { status: 404 } });
  });
});

// Posts the shorten form the way a browser would; each call is a new client unless one is given, so the rate limit stays out of the way.
function submit(url: string | undefined, clientIp: string = crypto.randomUUID()) {
  const body = new FormData();
  if (url !== undefined) body.set("url", url);
  const request = new Request(`${ORIGIN}/?index`, { method: "POST", body, headers: { "x-forwarded-for": clientIp } });
  return home.action({ request, params: {}, context: {} } as unknown as Parameters<typeof home.action>[0]);
}

// Shortens a URL through the route and returns just the new code.
async function shortenAndGetCode(url: string): Promise<string> {
  const result = (await submit(url)) as { shortUrl: string };
  return result.shortUrl.split("/s/")[1]!;
}

// Follows a short link with the given browser identity.
function visit(code: string, userAgent: string) {
  const request = new Request(`${ORIGIN}/s/${code}`, { headers: { "user-agent": userAgent } });
  return shortLink.loader({ request, params: { code }, context: {} } as unknown as Parameters<typeof shortLink.loader>[0]);
}

// Reads a link's click count from the stats page loader.
async function clicksFor(code: string): Promise<number | undefined> {
  const request = new Request(`${ORIGIN}/urls`);
  const { rows } = await stats.loader({ request, params: {}, context: {} } as unknown as Parameters<typeof stats.loader>[0]);
  return rows.find((row) => row.code === code)?.clicks;
}
