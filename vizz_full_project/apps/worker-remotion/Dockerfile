# ──────────────────────────────────────────────────────────────
# Vizz Remotion Worker — Node + headless Chromium + ffmpeg
#
# Chromium dependencies follow Remotion's official Docker guide.
# ──────────────────────────────────────────────────────────────

FROM node:22-bookworm-slim

# Headless Chromium shared libraries + ffmpeg + font set
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
        libnss3 libdbus-1-3 libatk1.0-0 libgbm-dev libasound2 \
        libxrandr2 libxkbcommon-dev libxfixes3 libxcomposite1 \
        libxdamage1 libatk-bridge2.0-0 libcups2 libpango-1.0-0 \
        libcairo2 \
        fonts-liberation fontconfig \
        ffmpeg \
        ca-certificates curl \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Dependencies first (cached when only source changes)
COPY package.json /app/package.json
RUN --mount=type=cache,target=/root/.npm \
    npm install --no-audit --no-fund --legacy-peer-deps

# Source
COPY tsconfig.json remotion.config.ts /app/
COPY remotion /app/remotion
COPY src /app/src

ENV NODE_ENV=production

# Run as a non-root user (node:* images ship one called `node`)
RUN mkdir -p /home/node/.cache && chown -R node:node /app /home/node
USER node

CMD ["npx", "tsx", "src/main.ts"]
