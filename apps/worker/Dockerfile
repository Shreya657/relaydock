FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@11.15.1 --activate
WORKDIR /app

COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/worker/package.json ./apps/worker/
COPY packages/db/package.json ./packages/db/

RUN pnpm install --frozen-lockfile --filter @relaydock/worker...

COPY packages/db ./packages/db
COPY apps/worker ./apps/worker

RUN pnpm --filter @relaydock/db exec prisma generate

ENV NODE_ENV=production
CMD ["pnpm", "--filter", "@relaydock/worker", "start"]