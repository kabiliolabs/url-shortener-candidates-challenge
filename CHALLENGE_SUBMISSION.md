# Submission

## What I Did

Refactor delivered in small, focused commits (see `git log`).

I prioritized correctness and persistence — unique codes, data surviving restarts,
Docker reproducibility — over UI polish, because a shortener that loses or collides
links is broken regardless of how it looks.

1. **Pure domain (`libs/engine`)**: removed the global `Map` and the 9-code generator;
   now `generateShortCode` (62-char alphabet, length 7, injectable rng), `urlSchema`
   (http/https only, no credentials, max 2048 chars) and the `LinkRepository` port with
   `DuplicateCodeError`. Unit tests with Vitest.
2. **Use cases + thin routes (`applications/web`)**: `LinkService` (creation with collision
   retry, resolution with click tracking, listing), `getPublicUrl` kept outside the domain,
   and routes that only parse input and map responses. An in-memory repository bridged the
   refactor (later kept as the test double); Prisma replaced it in the next block.
3. **Persistence with Prisma + SQLite**: `Link` model with `@unique` code, initial migration,
   PrismaClient singleton, and `PrismaLinkRepository` mapping infra errors to domain vocabulary
   (P2002 → `DuplicateCodeError` retry, P2025 → null). Atomic click counting via a single
   `UPDATE ... increment` (no read-modify-write race). SQLite was chosen so the reviewer runs
   one command with zero infrastructure; the repository port makes a later switch to Postgres
   a config change.
4. **HTTP contract + abuse protection**: index loader returns recent links plus aggregate stats
   (server-side count/aggregate); action responds 400 for invalid URLs and 429 when the per-IP
   creation limit is hit (sliding window, 10/10min, in memory). The client IP comes from
   `x-forwarded-for`, which is spoofable without a trusted proxy — a known limitation, not an
   oversight (see More Time). Security headers are sent on document responses and on the
   redirect itself, and the 404 page is friendlier.
5. **Clean, reusable UI**: the deliberately ugly page was replaced with a consistent neutral
   design. Reusable primitives built on Radix Slot/Label + cva + tailwind-merge (Button, Input,
   Card, Alert, Badge, Label), a shorten form with loading state (`useNavigation`), inline error
   feedback (`aria-live`), copy-to-clipboard, and a links table showing short link, original URL,
   clicks, last click and creation date with an empty state. SSR-rendered and responsive.
6. **Docker delivery**: openssl for Prisma engines on alpine, `prisma generate` during build,
   `migrate deploy` applied automatically at startup, and SQLite stored on a named volume so data
   survives `restart` and `down`/`up` — verified end-to-end (link created in Docker, restart and
   down/up, stats still showed 1 link / 3 clicks). README Docker Setup updated.

Tests cover the important parts: domain generator/URL validation (engine), the service layer
with the in-memory repository as a fake (collision retry, click tracking, stats), the rate
limiter with a fake clock, and the Prisma repository against a throwaway SQLite file.
31 tests, run with `pnpm test`; also available: `pnpm typecheck` and `pnpm build`.

## What I Would Do With More Time

- **Dedupe identical URLs**: reuse the existing link when the same URL is shortened twice
  (`@@unique([url])` or a lookup first).
- **Postgres instead of SQLite** via a second compose service: the repository port makes this
  a provider change, but migrations would need regenerating for Postgres.
- **Distributed rate limiting**: the current limiter is per-process in-memory; with more than
  one instance it would move to Redis and the IP would be trusted only behind a configured proxy.
- **E2E tests** (Playwright) covering create → redirect → click count → rate limit, and a test
  for the action/loader with `createRoutesStub`.
- **Product polish**: pagination in the list, expiration/TTL for links, custom codes, edit/delete,
  QR codes, CSP with nonces, and a slimmer Docker image (prune devDependencies after migrating).

## AI Usage

AI tools were used as a planning and coding partner throughout, following my own workflow:
per-block plan → AI proposal → accept/adjust/reject with a reason → verify → commit.
The full curated log is in [`docs/AI_USAGE.md`](./docs/AI_USAGE.md). Architecture decisions,
scope cuts, security rules and every verification (tests, typecheck, curl smoke, Docker
restart/volume checks) were reviewed and executed by me, not delegated.

Example prompts:

1. "Design the LinkRepository port and the service use cases" — accepted the port/use-case
   split; I chose to keep an in-memory implementation as the test double so every commit
   stays green.
2. "Map Prisma error codes to domain errors in a LinkRepository adapter" — accepted the
   P2002/P2025 mapping as proposed.
3. "Generate shadcn-style Button/Input/Card components with Radix Slot, cva and tailwind-merge
   without the shadcn CLI" — used as scaffolding, then hand-adjusted to a single neutral palette
   and focus-ring accessibility.

Notable AI output I rejected or corrected: an annotation that collided with React Router's
`DataWithResponseInit` type (fixed by typing `data<T>()` generics instead), a hostname check
that accepted hosts without a valid domain (e.g. `https://.com`), and an initial test that
asserted reserved codes against the wrong schema. None of those reached a commit without my
own verification. Some environment issues were caught by my own verification rather than
suggested by the AI: pnpm 10 blocking Prisma's postinstall scripts (`onlyBuiltDependencies`)
and keeping the Prisma client out of the server bundle (`ssr.external`).

## Feedback

The challenge is clear, the deliberately broken baseline is fun to fix, and the ~2h timebox
plus the "prioritize" guidance make it a realistic engineering exercise rather than a race.
Docker as a hard requirement was a great reality check.

One small suggestion: when smoke-testing with curl, index-route actions need `?index`
(standard React Router behavior). A note in the README could save candidates a few minutes.
