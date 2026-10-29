# -------------------------------------------------------------
# Stage 1: Build React Frontend with Vite
# -------------------------------------------------------------
FROM node:22-bookworm-slim AS frontend-builder
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# -------------------------------------------------------------
# Stage 2: Production Runner
# -------------------------------------------------------------
FROM node:22-bookworm-slim AS runner

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3001

RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*

# Copy package manifests and install production dependencies
COPY package*.json ./
RUN npm ci --omit=dev

# Copy built frontend dist and application backend
COPY --from=frontend-builder /app/dist ./dist
COPY server ./server
COPY tsconfig.node.json ./tsconfig.node.json

EXPOSE 3001

CMD ["npm", "run", "server:start"]
