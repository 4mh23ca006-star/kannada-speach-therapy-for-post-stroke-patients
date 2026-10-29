# -------------------------------------------------------------
# Stage 1: Build React Frontend with Vite
# -------------------------------------------------------------
FROM node:20-bookworm-slim AS frontend-builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# -------------------------------------------------------------
# Stage 2: Production Runner (Node.js + Python + SQLite)
# -------------------------------------------------------------
FROM node:20-bookworm-slim AS runner

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3001

# Install Python 3 & audio processing system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    python3-pip \
    python3-venv \
    libsndfile1 \
    ffmpeg \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Set up Python virtual environment for Vowel AI service
COPY src/components/vowel-service/requirements.txt /app/vowel-requirements.txt
RUN python3 -m venv /opt/venv && \
    /opt/venv/bin/pip install --no-cache-dir -r /app/vowel-requirements.txt

# Install Node production dependencies
COPY package*.json ./
RUN npm ci --omit=dev

# Copy built frontend dist and application backend
COPY --from=frontend-builder /app/dist ./dist
COPY server ./server
COPY src/components/vowel-service ./src/components/vowel-service
COPY tsconfig.node.json ./tsconfig.node.json

EXPOSE 3001

CMD ["npm", "run", "server:start"]
