"""Generations endpoints.

POST /generations — submit a story; runs the agent for one turn,
                    persists Scene IR to a fresh generation row.
GET  /generations/{id} — fetch the current state of a generation.
"""

from __future__ import annotations

import logging
import uuid
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, status
from langchain_core.messages import BaseMessage
from redis.asyncio import Redis
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from vizz_api.agent import AgentContext, run_agent_once
from vizz_api.db import get_checkpointer, get_db_session, get_db_session_factory
from vizz_api.models import Generation, GenerationStatus, Project, RenderEngine
from vizz_api.redis_client import get_redis
from vizz_api.models.user import DEV_USER_ID
from vizz_api.schemas.generations import (
    CreateGenerationRequest,
    CreateGenerationResponse,
    GetGenerationResponse,
    RefineGenerationRequest,
)

logger = logging.getLogger("vizz.routers.generations")

router = APIRouter(prefix="/generations", tags=["generations"])


def _serialize_messages(result: dict[str, Any]) -> list[dict[str, Any]]:
    """Turn LangChain BaseMessage objects into JSON-serializable dicts."""
    out: list[dict[str, Any]] = []
    for msg in result.get("messages", []):
        if isinstance(msg, BaseMessage):
            out.append(
                {
                    "type": msg.type,
                    "content": msg.content,
                    "tool_calls": getattr(msg, "tool_calls", None),
                    "name": getattr(msg, "name", None),
                }
            )
        else:
            out.append(msg if isinstance(msg, dict) else {"content": str(msg)})
    return out


@router.post(
    "",
    response_model=CreateGenerationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_generation(
    body: CreateGenerationRequest,
    db: Annotated[AsyncSession, Depends(get_db_session)],
    session_factory: Annotated[
        async_sessionmaker[AsyncSession], Depends(get_db_session_factory)
    ],
    redis: Annotated[Redis, Depends(get_redis)],
    checkpointer: Annotated[Any, Depends(get_checkpointer)],
) -> CreateGenerationResponse:
    """Create a Generation by running the agent on a story."""
    # 1) Resolve or create a Project
    if body.project_id is not None:
        project = await db.get(Project, body.project_id)
        if project is None:
            raise HTTPException(404, f"Project {body.project_id} not found")
    else:
        project = Project(
            user_id=DEV_USER_ID,
            title=body.project_title or _auto_title(body.story),
            persona=body.persona,
        )
        db.add(project)
        await db.flush()

    # 2) Create the Generation row up-front so the agent has an ID to write to.
    #    Engine defaults to manim and will be overwritten by the pick_engine tool.
    generation = Generation(
        project_id=project.id,
        engine=RenderEngine.MANIM.value,
        status=GenerationStatus.PLANNING.value,
    )
    db.add(generation)
    await db.flush()
    await db.commit()
    gen_id = generation.id
    project_id = project.id

    # 3) Build agent context and run
    ctx = AgentContext(
        user_id=DEV_USER_ID,
        project_id=project_id,
        generation_id=gen_id,
        db_session_factory=session_factory,
        redis=redis,
        brand_kit_id=body.brand_kit_id,
    )
    user_message = _format_user_message(body)
    try:
        result = await run_agent_once(
            context=ctx,
            user_message=user_message,
            mode="create",
            checkpointer=checkpointer,
            thread_id=str(project_id),
        )
    except Exception as exc:  # noqa: BLE001
        logger.exception("agent run failed for gen=%s", gen_id)
        # Mark the generation as failed so callers see something useful.
        await db.execute(
            Generation.__table__.update()
            .where(Generation.id == gen_id)
            .values(status=GenerationStatus.FAILED.value, error_message=str(exc))
        )
        await db.commit()
        raise HTTPException(500, f"agent error: {exc}") from exc

    # 4) Re-read the row to get whatever the tools wrote.
    #    Tools opened their own sessions and committed. Our `db` session
    #    has the row cached from step 2, so we open a fresh session via
    #    the factory to bypass the identity map.
    async with session_factory() as fresh:
        refreshed = await fresh.get(Generation, gen_id)
    assert refreshed is not None

    return CreateGenerationResponse(
        project_id=project_id,
        generation_id=gen_id,
        status=refreshed.status,
        engine=refreshed.engine,
        scene_ir=refreshed.scene_ir_json,
        agent_messages=_serialize_messages(result),
    )


@router.post(
    "/{generation_id}/refine",
    response_model=CreateGenerationResponse,
    status_code=status.HTTP_200_OK,
)
async def refine_generation(
    generation_id: uuid.UUID,
    body: RefineGenerationRequest,
    db: Annotated[AsyncSession, Depends(get_db_session)],
    session_factory: Annotated[
        async_sessionmaker[AsyncSession], Depends(get_db_session_factory)
    ],
    redis: Annotated[Redis, Depends(get_redis)],
    checkpointer: Annotated[Any, Depends(get_checkpointer)],
) -> CreateGenerationResponse:
    """Apply a single refinement turn to an existing generation."""
    gen = await db.get(Generation, generation_id)
    if gen is None:
        raise HTTPException(404, f"Generation {generation_id} not found")
    if gen.scene_ir_json is None:
        raise HTTPException(
            400, "Generation has no Scene IR yet — refine is only valid after a successful create."
        )

    ctx = AgentContext(
        user_id=DEV_USER_ID,
        project_id=gen.project_id,
        generation_id=gen.id,
        db_session_factory=session_factory,
        redis=redis,
    )
    user_message = _format_refine_message(body.message, gen.scene_ir_json, gen.engine)
    try:
        result = await run_agent_once(
            context=ctx,
            user_message=user_message,
            mode="edit",
            engine=gen.engine,
            checkpointer=checkpointer,
            thread_id=str(gen.project_id),
        )
    except Exception as exc:  # noqa: BLE001
        logger.exception("refine agent run failed for gen=%s", generation_id)
        raise HTTPException(500, f"agent error: {exc}") from exc

    async with session_factory() as fresh:
        refreshed = await fresh.get(Generation, generation_id)
    assert refreshed is not None

    return CreateGenerationResponse(
        project_id=refreshed.project_id,
        generation_id=refreshed.id,
        status=refreshed.status,
        engine=refreshed.engine,
        scene_ir=refreshed.scene_ir_json,
        agent_messages=_serialize_messages(result),
    )


@router.post("/{generation_id}/undo", response_model=GetGenerationResponse)
async def undo_generation(
    generation_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db_session)],
    redis: Annotated[Redis, Depends(get_redis)],
) -> GetGenerationResponse:
    """Roll back to the previous Scene IR and re-enqueue a render."""
    from vizz_api.queue import QueuePublisher, RenderJob, RenderQuality

    gen = await db.get(Generation, generation_id)
    if gen is None:
        raise HTTPException(404, f"Generation {generation_id} not found")
    if not gen.scene_ir_history:
        raise HTTPException(400, "Nothing to undo — no prior IR in history.")

    history = list(gen.scene_ir_history)
    previous_ir = history.pop()

    gen.scene_ir_json = previous_ir
    gen.scene_ir_history = history
    gen.status = GenerationStatus.PLANNING.value
    await db.commit()
    await db.refresh(gen)

    # Re-enqueue a preview render of the restored IR.
    job = RenderJob(
        generation_id=gen.id,
        project_id=gen.project_id,
        engine=gen.engine,  # type: ignore[arg-type]
        quality=RenderQuality.PREVIEW,
        scene_ir=gen.scene_ir_json,  # type: ignore[arg-type]
        scene_ir_version=gen.scene_ir_version,
    )
    publisher = QueuePublisher(redis)
    await publisher.publish(job)
    logger.info(
        "undo: gen=%s history_remaining=%d", gen.id, len(history),
    )

    return GetGenerationResponse(
        id=gen.id,
        project_id=gen.project_id,
        engine=gen.engine,
        status=gen.status,
        scene_ir_version=gen.scene_ir_version,
        scene_ir=gen.scene_ir_json,
        preview_url=gen.preview_url,
        final_url=gen.final_url,
        preview_gif_url=gen.preview_gif_url,
        final_gif_url=gen.final_gif_url,
        history_depth=len(gen.scene_ir_history or []),
        error_message=gen.error_message,
        created_at=gen.created_at,
        updated_at=gen.updated_at,
    )


@router.post("/{generation_id}/export-final", status_code=status.HTTP_202_ACCEPTED)
async def export_final(
    generation_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db_session)],
    redis: Annotated[Redis, Depends(get_redis)],
) -> dict[str, str]:
    """Enqueue a high-resolution render of the current IR.

    The same worker that did the preview picks it up; the existing
    quality-aware code paths render at 1080p (animations) or 2× the
    preview canvas (Mermaid). When it lands, the generation row's
    `final_url` column is filled and `render_done` fires with
    `data.quality == "final"`.
    """
    from vizz_api.queue import QueuePublisher, RenderJob, RenderQuality

    gen = await db.get(Generation, generation_id)
    if gen is None:
        raise HTTPException(404, f"Generation {generation_id} not found")
    if gen.scene_ir_json is None:
        raise HTTPException(400, "Generation has no IR — generate a preview first.")

    job = RenderJob(
        generation_id=gen.id,
        project_id=gen.project_id,
        engine=gen.engine,  # type: ignore[arg-type]
        quality=RenderQuality.FINAL,
        scene_ir=gen.scene_ir_json,
        scene_ir_version=gen.scene_ir_version,
    )
    publisher = QueuePublisher(redis)
    msg_id = await publisher.publish(job)
    logger.info("export_final: gen=%s job=%s", gen.id, job.job_id)
    return {
        "msg_id": msg_id,
        "job_id": str(job.job_id),
        "generation_id": str(gen.id),
    }


@router.get("/{generation_id}", response_model=GetGenerationResponse)
async def get_generation(
    generation_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db_session)],
) -> GetGenerationResponse:
    row = await db.get(Generation, generation_id)
    if row is None:
        raise HTTPException(404, f"Generation {generation_id} not found")
    return GetGenerationResponse(
        id=row.id,
        project_id=row.project_id,
        engine=row.engine,
        status=row.status,
        scene_ir_version=row.scene_ir_version,
        scene_ir=row.scene_ir_json,
        preview_url=row.preview_url,
        final_url=row.final_url,
        preview_gif_url=row.preview_gif_url,
        final_gif_url=row.final_gif_url,
        history_depth=len(row.scene_ir_history or []),
        error_message=row.error_message,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


# ─── helpers ─────────────────────────────────────────────────


def _auto_title(story: str) -> str:
    first = story.strip().split("\n", 1)[0]
    return (first[:80] + "…") if len(first) > 80 else first


def _format_user_message(body: CreateGenerationRequest) -> str:
    parts = [f"Story:\n{body.story.strip()}"]
    if body.persona:
        parts.append(f"Persona: {body.persona}")
    parts.append(f"Aspect ratio: {body.aspect_ratio.value}")
    if body.brand_kit_id is not None:
        # Signal to the agent that a brand kit is in play.
        # The id itself lives in AgentContext; this string is just a
        # nudge so the LLM remembers to call apply_brand_kit.
        parts.append(
            "BRAND_KIT_ATTACHED: yes. Call `apply_brand_kit` after "
            "write_scene_ir to paint the IR with the brand colors."
        )
    return "\n\n".join(parts)


def _format_refine_message(
    request: str,
    scene_ir: dict[str, Any] | None,
    engine: str | None = None,
) -> str:
    """Pack the user's request together with a digest of the current IR
    so the LLM doesn't have to guess at scene ids or current state."""
    if scene_ir is None:
        return request

    # Mermaid path — include the full current source.
    if engine == "mermaid" or scene_ir.get("kind") == "mermaid":
        title = scene_ir.get("title", "")
        theme = scene_ir.get("theme", "dark")
        bg = scene_ir.get("background", "#0f1116")
        mermaid = scene_ir.get("mermaid", "")
        digest = (
            f"CURRENT_MERMAID\n"
            f"title: {title!r}\n"
            f"theme: {theme}\n"
            f"background: {bg}\n"
            f"mermaid:\n```\n{mermaid}\n```"
        )
        return f"USER_REQUEST:\n{request.strip()}\n\n{digest}"

    # Animation path — scene-by-scene digest.
    title = scene_ir.get("title", "")
    aspect = scene_ir.get("aspect_ratio", "16:9")
    bg = (scene_ir.get("background") or {}).get("color", "#0f1116")
    scene_lines: list[str] = []
    for i, s in enumerate(scene_ir.get("scenes", []), start=1):
        sid = s.get("id", "?")
        dur = s.get("duration_sec", 0)
        blocks = s.get("blocks", [])
        block_summary = []
        for j, b in enumerate(blocks):
            role = b.get("role", "body")
            text = (b.get("text") or "").strip()
            if len(text) > 60:
                text = text[:60] + "…"
            block_summary.append(f"      [{j}] {role}: {text!r}")
        scene_lines.append(
            f"  scene #{i}  id={sid!r}  duration={dur}s\n"
            + "\n".join(block_summary)
        )
    digest = (
        f"CURRENT_SCENE_IR\n"
        f"title: {title!r}\n"
        f"aspect_ratio: {aspect}\n"
        f"background: {bg}\n"
        f"scenes:\n" + "\n".join(scene_lines)
    )
    return f"USER_REQUEST:\n{request.strip()}\n\n{digest}"
