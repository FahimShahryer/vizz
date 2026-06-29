"""Wire protocol for the render queue.

Both Python and Node workers serialize/deserialize this same JSON
envelope. Keep the schema stable; bump `protocol_version` for breaking
changes and let consumers reject unknown versions.
"""

from __future__ import annotations

import enum
import uuid
from datetime import datetime, timezone
from typing import Any, Literal

from pydantic import BaseModel, Field

# Single stream for all render jobs. Workers filter by `engine`
# inside the job envelope. We can shard later by adding per-engine
# streams without changing the producer API.
STREAM_RENDER = "vizz:render"

# Consumer group name shared by all render workers.
GROUP_RENDER_WORKERS = "vizz-workers"

PROTOCOL_VERSION = 1


class RenderQuality(str, enum.Enum):
    PREVIEW = "preview"    # 720p, fast — for conversational editing
    FINAL = "final"        # full resolution for export


class RenderJob(BaseModel):
    """A single render request flowing through Redis Streams."""

    protocol_version: Literal[1] = PROTOCOL_VERSION

    # Identification
    job_id: uuid.UUID = Field(default_factory=uuid.uuid4)
    generation_id: uuid.UUID
    project_id: uuid.UUID

    # Routing
    engine: Literal["remotion", "manim", "mermaid"]
    quality: RenderQuality = RenderQuality.PREVIEW

    # Payload
    scene_ir: dict[str, Any]
    scene_ir_version: int = 1

    # Tracing
    enqueued_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    # For dev / smoke tests — workers can short-circuit if true.
    dry_run: bool = False
