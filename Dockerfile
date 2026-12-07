# ==========================================
# Stage 1: Build & Compile
# ==========================================
FROM oven/bun:1-alpine AS builder

WORKDIR /app

# Copy dependency manifests
COPY package.json bun.lock ./

# Install dependencies without lifecycle scripts (avoid husky pre-commit failure in container)
RUN bun install --frozen-lockfile --ignore-scripts

# Copy Prisma schema & configs for client generation
COPY prisma ./prisma
COPY prisma.config.ts tsconfig.json vite.config.ts ./
RUN bun x prisma generate

# Copy source code and static assets
COPY src ./src
COPY static ./static

# Build SvelteKit production bundle
RUN bun run build

# ==========================================
# Stage 2: Production Runtime (Alpine)
# ==========================================
FROM node:22-alpine AS runner

WORKDIR /app

# Install curl for healthcheck and openssl for Prisma query engine
RUN apk add --no-cache curl openssl

ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0
ENV BODY_SIZE_LIMIT=15M

# Install production dependencies & clean npm cache
COPY package.json bun.lock ./
RUN npm install --omit=dev --ignore-scripts --no-audit --no-fund \
  && npm cache clean --force \
  && rm -rf /root/.npm /tmp/*

# Copy Prisma schema, config, migrations, and generated client (Alpine musl only)
COPY prisma ./prisma
COPY prisma.config.ts ./
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
RUN rm -f /app/node_modules/.prisma/client/*windows* /app/node_modules/.prisma/client/*darwin* /app/node_modules/.prisma/client/*debian* || true

# Copy built server from builder
COPY --from=builder /app/build ./build

# Create directory for persistent uploads
RUN mkdir -p /app/uploads/receipts

EXPOSE 3000

CMD ["node", "build"]
