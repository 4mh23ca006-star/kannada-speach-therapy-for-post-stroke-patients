# Dockerfile for Kannada Speak Aid (Web Frontend + Express Backend)
FROM node:20-slim AS builder

WORKDIR /app

# Copy package manifests and install dependencies
COPY package*.json ./
RUN npm ci

# Copy full application code and build Vite static bundle
COPY . .
RUN npm run build

# Production image
FROM node:20-slim AS runner

WORKDIR /app

ENV NODE_ENV=production

# Copy built dist and node_modules / package.json
COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server ./server
COPY --from=builder /app/tsconfig.node.json ./tsconfig.node.json

EXPOSE 3001

CMD ["npm", "run", "server:start"]
