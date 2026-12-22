# Stage 1: Build TypeScript API and Vite React frontend
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json

RUN npm ci --no-audit --no-fund

COPY apps/api ./apps/api
COPY apps/web ./apps/web

# Leave VITE_API_URL empty so frontend calls same-origin /api/*
ENV VITE_API_URL=""
RUN npm --workspace apps/api run build && npm --workspace apps/web run build

# Stage 2: Minimal production runtime (single origin on 0.0.0.0:8080)
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080
ENV SERVE_STATIC=true

COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json

RUN npm ci --omit=dev --workspace @tableback/api --no-audit --no-fund && \
    npm cache clean --force

COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/web/dist ./apps/web/dist

# Ensure non-root runtime user
RUN addgroup -S tableback && adduser -S tableback -G tableback && \
    mkdir -p /app/data && chown -R tableback:tableback /app
USER tableback

EXPOSE 8080

CMD ["node", "apps/api/dist/index.js"]
