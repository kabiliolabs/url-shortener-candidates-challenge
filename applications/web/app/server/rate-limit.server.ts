const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 10;

type Clock = () => number;

/**
 * Fixed-window rate limiter per key (client IP).
 *
 * Kept in memory on purpose: zero infrastructure and instant. Its limits
 * are documented in the submission (per-process state resets on restart,
 * IP comes from a header that is only trustworthy behind a proxy).
 */
export class SlidingWindowRateLimiter {
  private hits = new Map<string, number[]>();

  constructor(private readonly clock: Clock = () => Date.now()) {}

  isAllowed(key: string): boolean {
    const now = this.clock();
    const cutoff = now - WINDOW_MS;
    const recent = (this.hits.get(key) ?? []).filter((ts) => ts > cutoff);

    if (recent.length >= MAX_REQUESTS) {
      this.hits.set(key, recent);
      return false;
    }

    recent.push(now);
    this.hits.set(key, recent);
    return true;
  }

  reset(): void {
    this.hits.clear();
  }
}

export const creationRateLimiter = new SlidingWindowRateLimiter();

/**
 * Best-effort client IP. Direct connections have no peer info in the
 * Request, so we trust the first x-forwarded-for entry (documented
 * limitation: only meaningful behind a proxy that overwrites it).
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}
