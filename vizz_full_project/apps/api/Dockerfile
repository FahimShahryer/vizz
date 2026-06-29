# ──────────────────────────────────────────────────────────────
# Vizz API — FastAPI + LangChain agent gateway
# Multi-stage build using uv (Astral) per official uv-docker-example.
# ──────────────────────────────────────────────────────────────

# ─── Builder stage ───────────────────────────────────────────
FROM ghcr.io/astral-sh/uv:python3.12-bookworm-slim AS builder

ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_NO_DEV=1 \
    UV_PYTHON_DOWNLOADS=0

WORKDIR /app

# Install deps first (cached layer when only source changes).
# Note: we don't ship a uv.lock yet — first build resolves and creates one
# inside the container. Once the project stabilizes we'll commit a lockfile
# and switch to `uv sync --locked` for deterministic builds.
RUN --mount=type=cache,target=/root/.cache/uv \
    --mount=type=bind,source=pyproject.toml,target=pyproject.toml \
    uv sync --no-install-project

# Now copy source and install the project itself
COPY . /app
RUN --mount=type=cache,target=/root/.cache/uv \
    uv sync

# ─── Runtime stage ───────────────────────────────────────────
FROM python:3.12-slim-bookworm AS runtime

# Non-root user
RUN groupadd --system --gid 999 vizz \
 && useradd --system --gid 999 --uid 999 --create-home vizz

WORKDIR /app

# Copy the prebuilt venv + source from the builder
COPY --from=builder --chown=vizz:vizz /app /app

# Put the venv binaries on PATH
ENV PATH="/app/.venv/bin:$PATH" \
    PYTHONUNBUFFERED=1

USER vizz

EXPOSE 8000

# fastapi-cli (included with `fastapi[standard]`) runs uvicorn under the hood
# with sensible production defaults.
CMD ["fastapi", "run", "--host", "0.0.0.0", "--port", "8000", "src/vizz_api/main.py"]
