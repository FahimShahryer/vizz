"""LangGraph PostgresSaver wiring.

A single AsyncPostgresSaver is opened at app startup and shared across
all requests. Per-conversation state is partitioned by `thread_id`,
which we set to `project_id` — every refinement on the same project
shares one chat history with the agent.
"""

from __future__ import annotations

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from langgraph.checkpoint.postgres.aio import AsyncPostgresSaver

logger = logging.getLogger("vizz.agent.checkpointer")


def sqlalchemy_dsn_to_psycopg(dsn: str) -> str:
    """`postgresql+asyncpg://...` → `postgresql://...`.

    AsyncPostgresSaver uses psycopg (psycopg3) under the hood, which
    expects the bare `postgresql://` scheme.
    """
    if dsn.startswith("postgresql+asyncpg://"):
        return dsn.replace("postgresql+asyncpg://", "postgresql://", 1)
    return dsn


@asynccontextmanager
async def open_checkpointer(database_url: str) -> AsyncIterator[AsyncPostgresSaver]:
    """Open the checkpointer + ensure its tables exist.

    Yields the saver for the lifetime of the context. The connection
    pool is owned by the context manager — closing happens on exit.
    """
    psycopg_dsn = sqlalchemy_dsn_to_psycopg(database_url)
    logger.info("checkpointer: opening AsyncPostgresSaver")
    async with AsyncPostgresSaver.from_conn_string(psycopg_dsn) as cp:
        # Idempotent: creates the checkpoint tables on first run.
        await cp.setup()
        logger.info("checkpointer: setup complete")
        yield cp
