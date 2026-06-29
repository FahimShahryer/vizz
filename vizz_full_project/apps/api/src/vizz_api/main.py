"""Vizz API entrypoint.

Step 2: skeleton with lifespan-managed Postgres + Redis connections,
CORS, and a /health endpoint that exercises both.
"""

from __future__ import annotations

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from vizz_api.agent.checkpointer import open_checkpointer
from vizz_api.config import settings
from vizz_api.db import make_engine, make_session_factory
from vizz_api.redis_client import make_redis
from vizz_api.routers import brand_kits as brand_kits_router
from vizz_api.routers import dev as dev_router
from vizz_api.routers import generations as generations_router
from vizz_api.routers import projects as projects_router
from vizz_api.routers import sse as sse_router

logger = logging.getLogger("vizz.api")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Open shared infrastructure clients on startup, close on shutdown."""
    logger.info("startup: opening DB engine, Redis client, agent checkpointer")
    app.state.db_engine = make_engine(settings.database_url)
    app.state.db_sessionmaker = make_session_factory(app.state.db_engine)
    app.state.redis = make_redis(settings.redis_url)

    async with open_checkpointer(settings.database_url) as checkpointer:
        app.state.checkpointer = checkpointer
        try:
            yield
        finally:
            logger.info("shutdown: closing Redis and DB engine")
            await app.state.redis.aclose()
            await app.state.db_engine.dispose()


app = FastAPI(
    title="Vizz API",
    version="0.1.0",
    description="Agent gateway for the Vizz animation generator.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(generations_router.router)
app.include_router(projects_router.router)
app.include_router(sse_router.router)
app.include_router(brand_kits_router.router)
if settings.vizz_enable_dev:
    app.include_router(dev_router.router)
    logger.info("dev routes mounted at /dev/*")


@app.get("/health")
async def health() -> dict[str, str]:
    """Liveness + readiness check. Pings Postgres and Redis."""
    checks: dict[str, str] = {}

    # Postgres
    try:
        async with app.state.db_sessionmaker() as session:
            result = await session.execute(text("SELECT 1"))
            assert result.scalar_one() == 1
        checks["db"] = "ok"
    except Exception as exc:  # noqa: BLE001 — surface any error verbatim
        checks["db"] = f"error: {exc}"

    # Redis
    try:
        pong = await app.state.redis.ping()
        checks["redis"] = "ok" if pong else "error: no pong"
    except Exception as exc:  # noqa: BLE001
        checks["redis"] = f"error: {exc}"

    checks["status"] = (
        "ok" if checks["db"] == "ok" and checks["redis"] == "ok" else "degraded"
    )
    return checks


@app.get("/")
async def root() -> dict[str, str]:
    return {"service": "vizz-api", "version": "0.1.0"}
