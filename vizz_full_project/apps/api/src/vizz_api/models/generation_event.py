"""GenerationEvent — append-only log of what happened during a generation.

Each row is one moment in the agent loop or render pipeline:
- agent steps:    tool_call, tool_result, llm_thinking
- render lifecycle: render_started, render_progress, render_done, render_failed

The SSE endpoint in step 8 subscribes to a Redis channel keyed on the
generation_id and replays these events to the client. Persisting them
in Postgres also gives us a replay log for debugging without LangSmith.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import DateTime, ForeignKey, String, func, text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from vizz_api.models.base import Base

if TYPE_CHECKING:
    from vizz_api.models.generation import Generation


class GenerationEvent(Base):
    __tablename__ = "generation_events"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    generation_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("generations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    kind: Mapped[str] = mapped_column(String(64), nullable=False)
    payload: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )

    generation: Mapped["Generation"] = relationship(back_populates="events")

    def __repr__(self) -> str:
        return f"GenerationEvent(kind={self.kind!r}, gen={self.generation_id!r})"
