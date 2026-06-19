# ── Stage 1: Build React frontend ──────────────────────────
FROM node:22-alpine AS frontend-builder
WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

# ── Stage 2: Production runtime ────────────────────────────
FROM node:22-alpine AS production
WORKDIR /app

# Install backend deps (production only)
COPY backend/package*.json ./
RUN npm ci --omit=dev

# Copy backend source
COPY backend/ ./

# Copy built frontend into expected location
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

# Persistent data directory (mount a volume here on the host)
RUN mkdir -p /data

ENV NODE_ENV=production
ENV PORT=3001
ENV DB_PATH=/data/mule.db

EXPOSE 3001

# Auto-seed on first run (INSERT OR IGNORE makes it idempotent)
CMD ["sh", "-c", "node db/seed.js && node server.js"]
