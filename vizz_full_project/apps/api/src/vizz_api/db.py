"""Async SQLAlchemy engine + session factory.

Created once at app startup (via lifespan) and exposed through a
FastAPI dependency. We keep the engine on `app.state` so the rest of
the codebase doesn't reach for a module-level singleton.
"""

from __future__ import annotations

from collections.abc import AsyncIterator

from fastapi import Request
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)


def make_engine(database_url: str) -> AsyncEngine:
    """Build the AsyncEngine. Pool sizing kept conservative for laptop dev."""
    return create_async_engine(
        database_url,
        pool_size=5,
        max_overflow=10,
        pool_pre_ping=True,
        echo=False,
    )


def make_session_factory(engine: AsyncEngine) -> async_sessionmaker[AsyncSession]:
    return async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)


async def get_db_session(request: Request) -> AsyncIterator[AsyncSession]:
    """FastAPI dependency yielding an AsyncSession bound to a transaction.

    Usage:
        @router.get("/things")
        async def list_things(db: Annotated[AsyncSession, Depends(get_db_session)]):
            ...
    """
    factory: async_sessionmaker[AsyncSession] = request.app.state.db_sessionmaker
    async with factory() as session:
        yield session


def get_db_session_factory(request: Request) -> async_sessionmaker[AsyncSession]:
    """FastAPI dependency returning the session factory itself.

    Useful for code paths (e.g. background tools running inside the agent
    loop) that need to open *multiple* sessions, not a single bound one.
    """
    factory: async_sessionmaker[AsyncSession] = request.app.state.db_sessionmaker
    return factory


def get_checkpointer(request: Request):
    """Dependency returning the AsyncPostgresSaver from app state."""
    return request.app.state.checkpointer
