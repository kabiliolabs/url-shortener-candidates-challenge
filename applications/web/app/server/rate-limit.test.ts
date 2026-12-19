import { describe, expect, it } from "vitest";
import { getClientIp, SlidingWindowRateLimiter } from "./rate-limit.server";

function fakeClock(start = 1_000_000): () => number {
  let now = start;
  return () => now++;
}

describe("SlidingWindowRateLimiter", () => {
  it("allows up to the limit within the window", () => {
    const limiter = new SlidingWindowRateLimiter(fakeClock());

    for (let i = 0; i < 10; i++) {
      expect(limiter.isAllowed("1.1.1.1")).toBe(true);
    }
    expect(limiter.isAllowed("1.1.1.1")).toBe(false);
  });

  it("keeps keys independent", () => {
    const limiter = new SlidingWindowRateLimiter(fakeClock());
    for (let i = 0; i < 10; i++) limiter.isAllowed("1.1.1.1");

    expect(limiter.isAllowed("2.2.2.2")).toBe(true);
    expect(limiter.isAllowed("1.1.1.1")).toBe(false);
  });

  it("expires hits outside the window", () => {
    const clock = fakeClock(0);
    const limiter = new SlidingWindowRateLimiter(clock);

    for (let i = 0; i < 10; i++) limiter.isAllowed("1.1.1.1");
    expect(limiter.isAllowed("1.1.1.1")).toBe(false);

    // Advance past the 10-minute window.
    for (let i = 0; i < 10 * 60 * 1000; i++) clock();
    expect(limiter.isAllowed("1.1.1.1")).toBe(true);
  });
});

describe("getClientIp", () => {
  it("prefers the first x-forwarded-for entry", () => {
    const request = new Request("http://localhost/", {
      headers: { "x-forwarded-for": "203.0.113.7, 10.0.0.1" },
    });
    expect(getClientIp(request)).toBe("203.0.113.7");
  });

  it("falls back to x-real-ip and then unknown", () => {
    const withRealIp = new Request("http://localhost/", {
      headers: { "x-real-ip": "198.51.100.9" },
    });
    expect(getClientIp(withRealIp)).toBe("198.51.100.9");
    expect(getClientIp(new Request("http://localhost/"))).toBe("unknown");
  });
});
