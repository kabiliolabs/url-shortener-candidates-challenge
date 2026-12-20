# Submission

## What I Did

I prioritized correct behavior, a clear architecture and test-first development, and kept the UI clean but simple.

- **Fixed the core bugs.** The old generator had 9 possible codes and silently overwrote existing links on a clash, so a shared link could start pointing somewhere else. Codes are now 7 random base62 characters, and a collision is caught by the database and retried.
- **Hexagonal architecture enforced by packages.** `libs/engine` holds the domain and use cases with no dependencies, `libs/persistence` is the Prisma adapter, and the web app wires them in one composition root.
- **Persistence.** Prisma + SQLite on a Docker volume, so data survives restarts. Migrations run on container start.
- **Click statistics.** Counted atomically (proved by a test with 20 simultaneous visits), bots excluded, 302 redirects so repeat visits are counted. Shown on `/urls` with the last visit time.
- **Validation.** Only http/https targets (no `javascript:` or `data:` links), a 2048-character limit, and clear error messages. Malformed codes are rejected before any lookup.
- **Abuse prevention.** A rate limit of 10 shortens per client per minute, no links back to the shortener itself (no redirect loops), and a non-root Docker user.
- **Tests first.** 67 tests: domain, use cases, a contract suite that both repository implementations must pass, and route tests for status codes, redirects and counted visits.
- **UI.** shadcn/ui components, form errors announced to screen readers, loading state, a copy button, and a styled 404 for unknown links.

Each decision and its trade-off is in [DECISIONS.md](DECISIONS.md).

**Time.** About 3 hours of building after a planning session. Most of it went into tests that prove each decision (every key test was checked by breaking the code on purpose) and into the Prisma 7 setup.

## What I Would Do With More Time

Most of the extra time would go to monitoring, robustness and abuse protection, since a public shortener is an easy way to hide phishing and malware links.

- End-to-end browser tests.
- Split Analytics into its own context fed by a `ShortUrlVisited` event: referrers, countries, clicks over time.
- Pagination on `/urls`.
- Check target URLs against a phishing and malware blocklist (e.g. Google Safe Browsing) before shortening.
- Refuse targets that are themselves short links (bit.ly, t.co, ...), since chained redirects hide the real destination.
- A preview page (`/s/:code+`) showing where a link goes before following it.
- A way to report a link and disable it (the redirect returns 410 Gone).
- Limit 404s per client on `/s/:code`, so nobody can scan for valid codes.
- Monitor code collisions: count retries per shorten and alert when they rise. That signal says when to move to 8-character codes; raising the retry limit alone would only hide the problem.
- A CAPTCHA (e.g. Cloudflare Turnstile) once a client hits the rate limit, instead of only blocking.

Only relevant if the app runs on several instances, which is a big if: nothing in the setup (no Kubernetes or other orchestration) suggests it, so it comes last.

- A shared rate limit (Redis) and trusted proxy config, so limits hold across instances and can't be bypassed with a forged header.

## AI Usage

- **Planning before coding.** Before cloning, I used Claude Code to read the challenge, agree the architecture and write a commit-by-commit plan with a verification step for each commit. My CLAUDE.md rules: tests first, small commits, nothing committed without my review.
- **Two agents with different review depth.** One session handled infrastructure (Docker, Prisma boilerplate, UI kit) with light review: generated config and UI scaffolding, a deliberate trade-off for time. The main session handled domain, use cases, persistence and routes under full review. The split was by folder, so they never edited the same files.
- **Where I steered:**
  - Chose Prisma + SQLite and shadcn/ui, and moved the Prisma adapter into its own package so the dependency rule is enforced by `package.json`.
  - Asked for an explicit, deterministic collision test instead of relying on randomness; it became the first use-case test, and removing the retry makes it fail.
  - Added `null`/`undefined` cases to the URL tests, which exposed a crash on a missing form field.
  - Asked for a test proving malformed codes never reach storage.
  - Made the validation read like a checklist, with explicit constructors, and kept base62 codes after weighing lowercase-only.
  - Reprioritized "more time" from users and custom aliases to monitoring and abuse protection.
- **What the agents caught:** four runtime traps in the plan before any code (Prisma CLI missing from a production-only image, a root-owned data volume, `DATABASE_URL` not reaching Prisma in dev, Node 20 end of life), a Vitest version mismatch between packages, and a test file that dropped out of a commit during a rebase.
- **Example prompts:**
  - "Two agents: one does the repo setup, Docker, Prisma and UI changes with light review since it's not the highest priority; the logic and all the other development get a more intense review."
  - "There should be a test explicitly for collisions, set up in a particular way to make sure the code fails, not left at random."
  - "In resolve-short-url there should be a test to make sure the ShortCode.create errors are raised and handled properly."

## Feedback

It all happened really fast: a lot of requests in a 2-hour window (which is the idea). I think the point is what I chose to do in those 2 hours and how I did it.
