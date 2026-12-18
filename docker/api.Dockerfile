FROM node:24-alpine
RUN apk add --no-cache openssl && npm install -g pnpm@12.29.0
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/prisma7.config.ts apps/api/
COPY apps/api/prisma apps/api/prisma
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile --filter api-helpdesk...
COPY apps/api apps/api
WORKDIR /app/apps/api
RUN pnpm build
CMD ["node", "dist/main"]
