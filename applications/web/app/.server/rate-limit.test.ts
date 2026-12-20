// Behaviour of the shorten rate limit: 10 per client per minute, counted per client, reset after the window.

import { describe, expect, it } from "vitest";
import { checkShortenLimit } from "./rate-limit";

const START = 1_000_000;

describe("checkShortenLimit", () => {
  it("allows 10 shortens per client per minute and refuses the 11th", () => {
    // Arrange
    const request = fromClient("10.0.0.1");

    // Act
    const results = Array.from({ length: 11 }, (_, i) => checkShortenLimit(request, START + i).allowed);

    // Assert
    expect(results).toEqual([...Array(10).fill(true), false]);
  });

  it("counts each client separately", () => {
    // Arrange
    for (let i = 0; i < 10; i++) checkShortenLimit(fromClient("10.0.0.2"), START);

    // Act
    const other = checkShortenLimit(fromClient("10.0.0.3"), START);

    // Assert
    expect(other.allowed).toBe(true);
  });

  it("starts a fresh window once the minute has passed", () => {
    // Arrange
    for (let i = 0; i < 11; i++) checkShortenLimit(fromClient("10.0.0.4"), START);

    // Act
    const later = checkShortenLimit(fromClient("10.0.0.4"), START + 60_000);

    // Assert
    expect(later.allowed).toBe(true);
  });

  it("tells a refused client how many seconds to wait", () => {
    // Arrange
    for (let i = 0; i < 10; i++) checkShortenLimit(fromClient("10.0.0.5"), START);

    // Act
    const refused = checkShortenLimit(fromClient("10.0.0.5"), START + 15_000);

    // Assert
    expect(refused).toEqual({ allowed: false, retryAfterSeconds: 45 });
  });
});

// Builds a request as it arrives through a proxy that reports the client's address.
function fromClient(ip: string): Request {
  return new Request("http://sho.rt/?index", { method: "POST", headers: { "x-forwarded-for": ip } });
}
