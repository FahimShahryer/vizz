"""Wire-protocol mirror of vizz_api.queue.models.

Duplicated by design so the worker has no Python dependency on the
API package. Keep these two files in sync — any change to the
envelope is a protocol-version bump.
"""

from __future__ import annotations

import enum
import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

STREAM_RENDER = "vizz:render"
PROTOCOL_VERSION = 1

# Each engine has its OWN consumer group. Redis Streams delivers
# every message to every group, so per-engine groups means each
# worker independently sees every job and just acks the ones it
# doesn't care about. (Sharing one group would have caused jobs to
# get stolen by the wrong worker.)
GROUP_MANIM = "vizz-workers-manim"
GROUP_REMOTION = "vizz-workers-remotion"


class RenderQuality(str, enum.Enum):
    PREVIEW = "preview"
    FINAL = "final"


class RenderJob(BaseModel):
    protocol_version: Literal[1] = PROTOCOL_VERSION
    job_id: uuid.UUID
    generation_id: uuid.UUID
    project_id: uuid.UUID
    engine: Literal["remotion", "manim", "mermaid"]
    quality: RenderQuality = RenderQuality.PREVIEW
    scene_ir: dict[str, Any]
    scene_ir_version: int = 1
    enqueued_at: datetime
    dry_run: bool = False
