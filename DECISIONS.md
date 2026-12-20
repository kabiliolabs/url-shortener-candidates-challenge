# Decisions

Short records of the choices behind this refactor: what was decided, why, and what it costs.

## 1. Hexagonal layers enforced by packages

`libs/engine` (domain + use cases) has no runtime dependencies, `libs/persistence` holds the Prisma adapter, and `applications/web` wires them together in one composition root.
Why: the dependency rule is enforced by `package.json`, not by discipline. Engine code cannot import Prisma because Prisma is not installed there.
Cost: one more package to wire into turbo, tsconfig and Docker.

```mermaid
flowchart LR
  subgraph web["applications/web"]
    routes["app/routes<br/>_index · s.$code · urls"]
    server["app/.server<br/>container · http · rate-limit"]
    ui["app/components<br/>shadcn ui + presentational"]
  end
  subgraph persistence["libs/persistence"]
    prisma["prisma/<br/>schema · migrations"]
    adapter["src/<br/>prisma-client · prisma-short-url-repository · testing"]
  end
  subgraph engine["libs/engine"]
    application["src/application<br/>ports · use cases"]
    domain["src/domain<br/>ShortUrl · ShortCode · TargetUrl · errors"]
    testing["src/testing<br/>in-memory repo · contract suite"]
  end
  routes --> server
  routes --> ui
  server --> application
  server --> adapter
  adapter -. implements ports .-> application
  adapter --> prisma
  application --> domain
  testing -. implements ports .-> application
```

Arrows point toward what is depended on. Nothing points out of `domain`.

## 2. Only DDD's tactical patterns

Value objects, a repository port and domain errors. No bounded contexts.
Why: one concept (a short URL) and three use cases. If statistics grew into referrers, countries and time series, Analytics would become its own context fed by a `ShortUrlVisited` event.
`ShortUrl` is plain read-only data rather than a class with methods: its one behavior, counting a visit, has to be a single atomic database update (see 6), so a `registerClick()` method would never be used.

## 3. Value objects guard every way in

`TargetUrl` and `ShortCode` can only be created through `create()`, which enforces the rules, so the rest of the code never holds an unchecked URL or code.
`TargetUrl.create` accepts any input (`unknown`), and anything that isn't text counts as empty. A missing form field gets "Enter a URL to shorten." instead of a crash, and any future way in (an API, an import script) gets the same check.
Rules and user-facing messages sit at the top of each file, so each file reads like its own specification.

## 4. Short code design

7 characters of base62 from `crypto.getRandomValues`, with rejection sampling so every character is equally likely.
Sizing: 62^7 is about 3.5 trillion codes, so a 50% chance of any collision needs about 2.2 million links, and retries cover the rare clash well before that.
Alternative considered: deriving the code from a hash of the URL. Rejected because truncated hashes still collide, links to the same URL would share one click counter, and codes would be predictable. Every shortened link gets its own code and its own stats.

## 5. Insert first, retry on collision

The code is the primary key. `ShortenUrl` inserts and retries with a new code when the database reports a duplicate, up to 5 times.
Why: "check, then insert" has a race between the two steps. The unique constraint is the only exact collision check.

## 6. Atomic click counting

`recordVisit` is a single `clicks = clicks + 1` update, instead of loading the entity, incrementing in memory and saving.
Why: otherwise a race condition could lose a click. Correct data beats textbook purity here.
Proof: a contract test fires 20 visits at once and expects 20 clicks; a read-then-write version fails it against the real database.

## 7. 302 redirects, not 301

Browsers cache 301 redirects permanently, so repeat visits would never reach the server and never get counted.

## 8. Bots don't count as clicks

Link previews from WhatsApp, Slack and others fetch the URL. `isbot` (already in the template) filters them before a visit is recorded. Bots are still redirected.

## 9. Base URL from the request

The short link is built from the incoming request's origin, not `PUBLIC_URL`. That fixes `undefined/s/xx` links in dev, and the app works behind any host. The same host is used to refuse links back to the shortener itself.

## 10. Typed errors instead of Result types

Use cases throw typed domain errors, and one function in `app/.server/http.ts` maps them to status codes and messages: 400 for an invalid URL, 404 for both unknown and malformed codes (visitors can't probe which codes are well formed), and a logged, generic 500 for anything unexpected.
Why: TypeScript has no built-in Result type, so every call would need unwrapping. Mapping errors in one place at the HTTP boundary gives the same safety.

## 11. In-memory rate limit

10 shortens per minute per client, checked before validation so spamming invalid URLs counts too. Over the limit: 429 with a friendly message and `Retry-After`.
The app runs as a single instance, so an in-memory counter is all it needs: no extra service to run. Expired windows are pruned above 10,000 tracked clients so memory can't grow without bound.
Known limits: the client is identified by `x-forwarded-for`, which a client can forge unless a trusted proxy sets it; without a proxy (plain Docker) every client shares one bucket.

## 12. Prisma + SQLite

Prisma because the challenge recommends it and its migrations document the schema. SQLite because it needs no extra container and lives on a Docker volume.

## 13. shadcn/ui on the existing Tailwind

Components are copied into the repo, so they are ours to change, and they build on Tailwind, which was already set up. Bootstrap was ruled out because its CSS clashes with Tailwind.
Presentational components only receive props; routes do the wiring.

## 14. Testing strategy

- Tests were written before the code they cover, and each commit's key test was checked by breaking the code on purpose and watching it fail.
- Use-case tests run against an in-memory repository, which is our own code, so nothing is mocked.
- One contract suite runs against both repositories (in-memory and Prisma), which is what makes them interchangeable.
- Prisma and route tests use a throwaway SQLite file built from the committed `migration.sql`, so they test the real schema without needing the Prisma CLI.
- Route tests call loaders and actions with real `Request` objects and check status codes, redirects and counted visits.

## 15. Two AI agents, two review depths

Infrastructure and UI (Docker, Prisma boilerplate, shadcn kit and presentational components) were built by a second agent in its own git worktree, with light review. Domain, use cases, the repository adapter and routes were built in the main session, test first, with full review.
Why: the business logic is where bugs cost the most, so that's where review time went. Config and UI scaffolding are checked by their verification steps (Docker build, restart, typecheck) rather than line by line.
The agents owned separate folders, so they never edited the same files.

## 16. Patterns left out on purpose

- CQRS: commands and queries are already separate use cases. Separate read models only pay off when reads need their own shape.
- Domain events: nothing would listen yet. They become the way in if Analytics splits off.
- Mediator: with three use cases, direct calls are clearer and easier to step through.
- Rate-limiter port: one implementation forever until there is a second server instance.
- Users and ownership: `/urls` is public on purpose for this demo; ownership would restrict it to your own links.
