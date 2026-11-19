FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@11.15.1 --activate
WORKDIR /app

# Copy workspace manifests first for layer caching
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json ./apps/api/
COPY packages/db/package.json ./packages/db/
COPY packages/auth/package.json ./packages/auth/

RUN pnpm install --frozen-lockfile --filter @relaydock/api...

# Copy source code and generate Prisma client
COPY packages/db ./packages/db
COPY packages/auth ./packages/auth
COPY apps/api ./apps/api

RUN pnpm --filter @relaydock/db exec prisma generate

ENV NODE_ENV=production
EXPOSE 3001
CMD ["pnpm", "--filter", "@relaydock/api", "start"]