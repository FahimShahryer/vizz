# ──────────────────────────────────────────────────────────────
# Vizz Mermaid Worker — Node + headless Chromium (Puppeteer).
#
# @mermaid-js/mermaid-cli uses Puppeteer to render diagrams via
# Chromium. We install Puppeteer's required system libs (same set
# we use for the Remotion worker) plus fonts.
# ──────────────────────────────────────────────────────────────

FROM node:22-bookworm-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends \
        libnss3 libdbus-1-3 libatk1.0-0 libgbm-dev libasound2 \
        libxrandr2 libxkbcommon-dev libxfixes3 libxcomposite1 \
        libxdamage1 libatk-bridge2.0-0 libcups2 libpango-1.0-0 \
        libcairo2 \
        fonts-liberation fontconfig \
        ca-certificates curl \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json /app/package.json
RUN --mount=type=cache,target=/root/.npm \
    npm install --no-audit --no-fund

# Puppeteer doesn't auto-download Chrome under puppeteer-core (which
# is what mermaid-cli pulls in). Install Chrome Headless Shell into
# the system-wide cache so the `node` user can read it.
ENV PUPPETEER_CACHE_DIR=/opt/puppeteer
RUN mkdir -p /opt/puppeteer \
 && npx --yes puppeteer browsers install chrome-headless-shell \
 && chmod -R a+rX /opt/puppeteer

# Puppeteer config that disables the sandbox (required inside Docker)
RUN printf '%s\n' '{"args":["--no-sandbox","--disable-setuid-sandbox","--disable-dev-shm-usage"]}' \
    > /app/puppeteer-config.json

COPY tsconfig.json /app/
COPY src /app/src

ENV NODE_ENV=production \
    PUPPETEER_CONFIG=/app/puppeteer-config.json \
    PUPPETEER_CACHE_DIR=/opt/puppeteer

RUN mkdir -p /home/node/.cache && chown -R node:node /app /home/node
USER node

CMD ["npx", "tsx", "src/main.ts"]
