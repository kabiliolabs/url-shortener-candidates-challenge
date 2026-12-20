# URL Shortener

Shorten links, follow them, and see how many times each one was opened. Built for the Kabilio full-stack challenge as a refactor of a deliberately broken starter.

## Docker Setup

```bash
docker compose up --build
```

Open `http://localhost:3000`.

- Links are stored in SQLite on the `data` volume, so they survive `docker compose restart`.
- Migrations run automatically when the container starts, and the server runs as a non-root user.
- To start from an empty database: `docker compose down -v`.

## Without Docker (optional: hot reload and tests)

Docker is all you need to run the app. These steps are only for working on the code or running the tests. Requires Node 24+ and pnpm 10.20 (`corepack enable` picks the right version).

```bash
pnpm install
cp .env.example .env
pnpm --filter @url-shortener/persistence migrate:deploy
pnpm dev
```

Open `http://localhost:5173`.

## Tests

```bash
pnpm test        # domain, use cases, repository contract (in-memory and Prisma), routes
pnpm typecheck
```

Tests create their own throwaway SQLite databases, so they never touch your data.

## What's Inside

```
url-shortener/
├── applications/web/    # React Router app: routes, composition root, rate limit, UI
├── libs/engine/         # Domain and use cases, no runtime dependencies
└── libs/persistence/    # Prisma + SQLite adapter for the repository port
```

| Technology                                                         | Used for                                                       |
| ------------------------------------------------------------------ | -------------------------------------------------------------- |
| [pnpm](https://pnpm.io/) + [Turbo](https://turbo.build/)           | Workspaces and task running across the monorepo                |
| [React Router v7](https://reactrouter.com/)                        | Routing, loaders, actions and server rendering                 |
| [Prisma](https://www.prisma.io/) + SQLite                          | Schema, migrations and storage                                 |
| [shadcn/ui](https://ui.shadcn.com/) + [Tailwind CSS](https://tailwindcss.com/) | Accessible UI components and styling               |
| [Vitest](https://vitest.dev/)                                      | Tests                                                          |
| [isbot](https://github.com/omrilotan/isbot)                        | Not counting link-preview bots as visits                       |

## Routes

- `/`: shorten a URL
- `/s/:code`: redirect to the original URL (302) and count the visit
- `/urls`: every link with its click count and last visit

The reasons behind each choice are in [DECISIONS.md](DECISIONS.md).
