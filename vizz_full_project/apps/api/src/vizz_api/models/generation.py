"""Generation — one rendered artefact, with its canonical Scene IR.

The agent never edits engine code directly. It mutates `scene_ir_json`
(typed at the boundary by Pydantic Scene IR v1 models, see step 4).
A render is produced by compiling IR → engine code → MP4/GIF/PNG.
"""

from __future__ import annotations

import enum
import uuid
from typing import TYPE_CHECKING, Any

from sqlalchemy import ForeignKey, String, Text, text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from vizz_api.models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from vizz_api.models.generation_event import GenerationEvent
    from vizz_api.models.project import Project


class RenderEngine(str, enum.Enum):
    REMOTION = "remotion"
    MANIM = "manim"
    MERMAID = "mermaid"  # added in a later step


class GenerationStatus(str, enum.Enum):
    PENDING = "pending"        # row exists, agent hasn't planned yet
    PLANNING = "planning"      # agent is choosing engine / writing IR
    RENDERING = "rendering"    # worker is producing the file
    DONE = "done"
    FAILED = "failed"


class Generation(Base, TimestampMixin):
    __tablename__ = "generations"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    project_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Engine + status (stored as text, validated at API layer)
    engine: Mapped[str] = mapped_column(String(32), nullable=False)
    status: Mapped[str] = mapped_column(
        String(32), nullable=False, server_default=text("'pending'")
    )

    # Scene IR — the canonical, agent-editable representation of the animation
    scene_ir_version: Mapped[int] = mapped_column(
        nullable=False, server_default=text("1")
    )
    scene_ir_json: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)

    # Append-only stack of prior IRs. Each mutate_scene_ir / write_*
    # call pushes the previous scene_ir_json here before overwriting.
    # `POST /generations/{id}/undo` pops the last entry back into
    # scene_ir_json and re-renders.
    scene_ir_history: Mapped[list[dict[str, Any]]] = mapped_column(
        JSONB, nullable=False, default=list, server_default=text("'[]'::jsonb")
    )

    # Render outputs (filled by workers when done)
    preview_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    final_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    # GIF variants, only set by animation engines (mermaid is PNG-only).
    preview_gif_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    final_gif_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)

    # On failure
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)

    project: Mapped["Project"] = relationship(back_populates="generations")
    events: Mapped[list["GenerationEvent"]] = relationship(
        back_populates="generation", cascade="all, delete-orphan", order_by="GenerationEvent.created_at"
    )

    def __repr__(self) -> str:
        return f"Generation(id={self.id!r}, engine={self.engine!r}, status={self.status!r})"
