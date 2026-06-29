"""Developer-only endpoints — handy for smoke-testing internal wiring.

Mounted under /dev. Do NOT enable in production. (Step 10 will add a
runtime flag to disable.)
"""

from __future__ import annotations

import json
import uuid
from typing import Annotated, Any

from fastapi import APIRouter, Body, Depends, HTTPException
from pydantic import BaseModel, TypeAdapter, ValidationError
from redis.asyncio import Redis
from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession

from vizz_api.db import get_db_session
from vizz_api.models import Generation
from vizz_api.queue import QueuePublisher, RenderJob, RenderQuality
from vizz_api.redis_client import get_redis
from vizz_api.scene_ir import OpError, SceneIROp, SceneIRv1, apply_ops

router = APIRouter(prefix="/dev", tags=["dev"])

# A typed validator we can re-use to turn raw JSON op dicts into the
# proper discriminated-union instances.
_OP_LIST_ADAPTER = TypeAdapter(list[SceneIROp])


@router.post("/test-enqueue/{generation_id}")
async def test_enqueue(
    generation_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db_session)],
    redis: Annotated[Redis, Depends(get_redis)],
    quality: RenderQuality = RenderQuality.PREVIEW,
    dry_run: bool = True,
) -> dict[str, str | int]:
    """Publish a real RenderJob built from an existing generation row.

    Set `dry_run=true` so the consumer logs + acks without actually
    rendering — useful before workers know how to render anything.
    """
    gen = await db.get(Generation, generation_id)
    if gen is None:
        raise HTTPException(404, f"generation {generation_id} not found")
    if gen.scene_ir_json is None:
        raise HTTPException(400, "generation has no scene_ir_json — run the agent first")

    job = RenderJob(
        generation_id=gen.id,
        project_id=gen.project_id,
        engine=gen.engine,  # type: ignore[arg-type]
        quality=quality,
        scene_ir=gen.scene_ir_json,
        scene_ir_version=gen.scene_ir_version,
        dry_run=dry_run,
    )

    publisher = QueuePublisher(redis)
    msg_id = await publisher.publish(job)
    length = await publisher.stream_length()

    return {
        "msg_id": msg_id,
        "job_id": str(job.job_id),
        "stream_length": length,
    }


# ─── Scene IR ops sandbox ────────────────────────────────────


class ApplyOpsRequest(BaseModel):
    """Run a batch of typed ops against an IR. Two modes:

    * `scene_ir` provided → ops applied to that IR directly.
    * `generation_id` provided → ops applied to that generation's
      current IR; resulting IR is saved back to the row.
    """

    scene_ir: dict[str, Any] | None = None
    generation_id: uuid.UUID | None = None
    ops: list[dict[str, Any]]
    persist: bool = False


@router.post("/scene-ir/apply")
async def scene_ir_apply(
    body: ApplyOpsRequest,
    db: Annotated[AsyncSession, Depends(get_db_session)],
) -> dict[str, Any]:
    """Apply typed Scene IR ops. Used to validate the ops engine without
    going through the agent."""
    # Resolve the starting IR
    if body.scene_ir is not None and body.generation_id is None:
        try:
            ir = SceneIRv1.model_validate(body.scene_ir)
        except ValidationError as exc:
            raise HTTPException(400, f"scene_ir invalid: {exc.errors()}") from exc
    elif body.generation_id is not None and body.scene_ir is None:
        gen = await db.get(Generation, body.generation_id)
        if gen is None or gen.scene_ir_json is None:
            raise HTTPException(404, "generation not found or has no scene_ir")
        ir = SceneIRv1.model_validate(gen.scene_ir_json)
    else:
        raise HTTPException(
            400, "Provide exactly one of `scene_ir` or `generation_id`."
        )

    # Validate the ops list against the discriminated union
    try:
        ops = _OP_LIST_ADAPTER.validate_python(body.ops)
    except ValidationError as exc:
        raise HTTPException(400, {"ops_invalid": exc.errors()}) from exc

    # Apply (transactional)
    try:
        new_ir = apply_ops(ir, ops)
    except OpError as exc:
        raise HTTPException(422, {"op_error": str(exc)}) from exc

    payload = json.loads(new_ir.model_dump_json())

    if body.persist and body.generation_id is not None:
        # Use the session's existing auto-begun transaction (the earlier
        # db.get() opened one); commit explicitly at the end.
        await db.execute(
            update(Generation)
            .where(Generation.id == body.generation_id)
            .values(scene_ir_json=payload)
        )
        await db.commit()

    return {
        "ops_applied": len(ops),
        "scene_ir": payload,
        "persisted": body.persist and body.generation_id is not None,
    }
