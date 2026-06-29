"""Project-level endpoints.

The FE keeps a `project_id` for the whole refinement session (the
chat lives at the project level — each turn updates the latest
generation in that project). This router provides the convenience
endpoint:

  POST /projects/{id}/turn { message }

which finds the project's most recent generation and refines it.
The actual agent work lives in `routers.generations.refine_generation`
so the two endpoints share a single code path.
"""

from __future__ import annotations

import logging
import uuid
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException
from redis.asyncio import Redis
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from vizz_api.db import get_checkpointer, get_db_session, get_db_session_factory
from vizz_api.models import Generation, Project
from vizz_api.redis_client import get_redis
from vizz_api.routers.generations import refine_generation
from vizz_api.schemas.generations import (
    CreateGenerationResponse,
    RefineGenerationRequest,
)

logger = logging.getLogger("vizz.routers.projects")

router = APIRouter(prefix="/projects", tags=["projects"])


@router.post("/{project_id}/turn", response_model=CreateGenerationResponse)
async def project_turn(
    project_id: uuid.UUID,
    body: RefineGenerationRequest,
    db: Annotated[AsyncSession, Depends(get_db_session)],
    session_factory: Annotated[
        async_sessionmaker[AsyncSession], Depends(get_db_session_factory)
    ],
    redis: Annotated[Redis, Depends(get_redis)],
    checkpointer: Annotated[Any, Depends(get_checkpointer)],
) -> CreateGenerationResponse:
    """Append a turn to the project's chat thread.

    Resolves the latest non-failed generation in the project and
    forwards to /generations/{id}/refine — same checkpointer thread
    (`thread_id = project_id`) so the agent retains memory.
    """
    project = await db.get(Project, project_id)
    if project is None:
        raise HTTPException(404, f"Project {project_id} not found")

    stmt = (
        select(Generation)
        .where(Generation.project_id == project_id)
        .where(Generation.scene_ir_json.is_not(None))
        .order_by(Generation.created_at.desc())
        .limit(1)
    )
    latest = (await db.execute(stmt)).scalar_one_or_none()
    if latest is None:
        raise HTTPException(
            400, "Project has no completed planning step yet; create a generation first."
        )

    # Delegate to the existing refine handler (same agent, same thread).
    return await refine_generation(
        generation_id=latest.id,
        body=body,
        db=db,
        session_factory=session_factory,
        redis=redis,
        checkpointer=checkpointer,
    )
