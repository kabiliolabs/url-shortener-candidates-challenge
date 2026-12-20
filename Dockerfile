# Multi-stage image for the web app: build with all deps, run with production deps as the non-root node user.
FROM node:24-alpine AS base
ENV COREPACK_HOME=/usr/local/share/corepack
RUN corepack enable && corepack prepare pnpm@10.20.0 --activate
WORKDIR /app

# --- Dependencies: install everything for the build ---
FROM base AS dependencies
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY libs/engine/package.json ./libs/engine/
COPY applications/web/package.json ./applications/web/
COPY libs/persistence/package.json libs/persistence/prisma.config.ts ./libs/persistence/
COPY libs/persistence/prisma ./libs/persistence/prisma
RUN pnpm install --frozen-lockfile

# --- Build: compile the React Router app ---
FROM base AS build
COPY --from=dependencies /app/node_modules ./node_modules
COPY --from=dependencies /app/libs/engine/node_modules ./libs/engine/node_modules
COPY --from=dependencies /app/applications/web/node_modules ./applications/web/node_modules
COPY --from=dependencies /app/libs/persistence/node_modules ./libs/persistence/node_modules
COPY --from=dependencies /app/libs/persistence/src/generated ./libs/persistence/src/generated
COPY . .
RUN pnpm build

# --- Production: production deps only, build output, writable /data ---
FROM base AS production
ENV NODE_ENV=production
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY libs/engine/package.json ./libs/engine/
COPY applications/web/package.json ./applications/web/
COPY libs/persistence/package.json libs/persistence/prisma.config.ts ./libs/persistence/
COPY libs/persistence/prisma ./libs/persistence/prisma
RUN pnpm install --prod --frozen-lockfile
COPY libs/engine/src ./libs/engine/src
COPY libs/persistence/src ./libs/persistence/src
COPY --from=build /app/applications/web/build ./applications/web/build
RUN mkdir /data && chown node:node /data

WORKDIR /app/applications/web
EXPOSE 3000
USER node
CMD ["sh", "-c", "pnpm --filter @url-shortener/persistence migrate:deploy && pnpm start"]
