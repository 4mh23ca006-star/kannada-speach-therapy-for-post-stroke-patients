FROM node:22-bookworm-slim AS build

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential python3 python3-dev python3-venv libsndfile1 \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci

COPY backend/vowel-service/requirements.txt ./backend/vowel-service/requirements.txt
RUN python3 -m venv /opt/venv \
    && /opt/venv/bin/pip install --no-cache-dir -r backend/vowel-service/requirements.txt

COPY . .
RUN npm run build

FROM node:22-bookworm-slim AS runtime

WORKDIR /app
ENV NODE_ENV=production
ENV PYTHONUNBUFFERED=1
ENV PYTHON_BIN=/opt/venv/bin/python
ENV PATH="/opt/venv/bin:${PATH}"
ENV DB_PATH=/data/database.sqlite

RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential python3 libsndfile1 libgomp1 \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=build /app/dist ./dist
COPY --from=build /app/backend/server ./backend/server
COPY --from=build /app/backend/vowel-service ./backend/vowel-service
COPY --from=build /opt/venv /opt/venv

EXPOSE 3001

CMD ["npm", "run", "server:start"]
