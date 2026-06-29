"""Thin asyncpg wrapper for status updates.

The worker doesn't need full ORM — it only writes a few well-known
columns on `generations`. We use raw SQL via asyncpg to avoid pulling
the API's SQLAlchemy models across the package boundary.
"""

from __future__ import annotations

import logging
import uuid

import asyncpg

logger = logging.getLogger("vizz.worker.db")


def _asyncpg_dsn(database_url: str) -> str:
    """Convert SQLAlchemy-style DSN to plain Postgres DSN.

    Settings.DATABASE_URL is `postgresql+asyncpg://...`; asyncpg wants
    `postgresql://...`.
    """
    if database_url.startswith("postgresql+asyncpg://"):
        return database_url.replace("postgresql+asyncpg://", "postgresql://", 1)
    return database_url


async def _connect(database_url: str) -> asyncpg.Connection:
    return await asyncpg.connect(_asyncpg_dsn(database_url))


async def mark_rendering(database_url: str, generation_id: uuid.UUID) -> None:
    conn = await _connect(database_url)
    try:
        await conn.execute(
            """
            UPDATE generations
               SET status = 'rendering',
                   error_message = NULL,
                   updated_at = NOW()
             WHERE id = $1
            """,
            generation_id,
        )
    finally:
        await conn.close()


async def mark_done(
    database_url: str,
    *,
    generation_id: uuid.UUID,
    quality: str,
    url: str,
    gif_url: str | None = None,
) -> None:
    url_col = "preview_url" if quality == "preview" else "final_url"
    gif_col = "preview_gif_url" if quality == "preview" else "final_gif_url"
    conn = await _connect(database_url)
    try:
        if gif_url:
            await conn.execute(
                f"""
                UPDATE generations
                   SET {url_col} = $1,
                       {gif_col} = $2,
                       status = 'done',
                       error_message = NULL,
                       updated_at = NOW()
                 WHERE id = $3
                """,
                url,
                gif_url,
                generation_id,
            )
        else:
            await conn.execute(
                f"""
                UPDATE generations
                   SET {url_col} = $1,
                       status = 'done',
                       error_message = NULL,
                       updated_at = NOW()
                 WHERE id = $2
                """,
                url,
                generation_id,
            )
    finally:
        await conn.close()


async def mark_failed(
    database_url: str,
    *,
    generation_id: uuid.UUID,
    error_message: str,
) -> None:
    conn = await _connect(database_url)
    try:
        await conn.execute(
            """
            UPDATE generations
               SET status = 'failed',
                   error_message = $1,
                   updated_at = NOW()
             WHERE id = $2
            """,
            error_message[:4000],
            generation_id,
        )
    finally:
        await conn.close()
