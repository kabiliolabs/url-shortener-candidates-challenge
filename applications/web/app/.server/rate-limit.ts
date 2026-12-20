// Shorten rate limit: a fixed one-minute window per client, kept in memory because the app runs as one instance.

const LIMIT = 10;
const WINDOW_MS = 60_000;
// Above this many tracked clients, expired windows are dropped so forged client keys can't grow memory forever.
const PRUNE_ABOVE = 10_000;

const windows = new Map<string, { start: number; count: number }>();

// Counts one shorten for the request's client and says whether it is allowed, and if not, how long to wait.
export function checkShortenLimit(
  request: Request,
  now: number = Date.now(),
): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  if (windows.size > PRUNE_ABOVE) pruneExpired(now);

  const key = clientKey(request);
  const window = windows.get(key);
  if (!window || now - window.start >= WINDOW_MS) {
    windows.set(key, { start: now, count: 1 });
    return { allowed: true };
  }

  window.count++;
  if (window.count <= LIMIT) return { allowed: true };
  return { allowed: false, retryAfterSeconds: Math.ceil((window.start + WINDOW_MS - now) / 1000) };
}

// shortcut: trusts the first x-forwarded-for entry, which a client can forge unless a trusted proxy sets it; read the socket address via a custom server once this runs behind a known proxy.
function clientKey(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

// Removes windows that have already ended.
function pruneExpired(now: number) {
  for (const [key, window] of windows) {
    if (now - window.start >= WINDOW_MS) windows.delete(key);
  }
}
