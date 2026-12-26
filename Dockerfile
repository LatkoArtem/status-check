FROM node:22-alpine AS base

# ── deps: install node_modules ─────────────────────────────────────────────
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN corepack enable pnpm && pnpm install --frozen-lockfile

# ── builder: compile Next.js ────────────────────────────────────────────────
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# NEXT_PUBLIC_* vars are baked into the JS bundle at build time.
# docker-compose.yml passes the real values.
ARG NEXT_PUBLIC_SUPABASE_URL=http://localhost:3000
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG SUPABASE_INTERNAL_URL=http://kong:8000
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY
ENV SUPABASE_INTERNAL_URL=$SUPABASE_INTERNAL_URL
ENV NEXT_TELEMETRY_DISABLED=1

RUN mkdir -p public && corepack enable pnpm && pnpm build

# ── runner: minimal production image ───────────────────────────────────────
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs \
 && adduser  --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
# Node closes an idle connection after 5 seconds. A form sent at that moment is lost.
ENV KEEP_ALIVE_TIMEOUT=65000
CMD ["node", "server.js"]
