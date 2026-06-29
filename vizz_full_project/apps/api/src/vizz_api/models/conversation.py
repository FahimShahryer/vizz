"""Conversation — the chat-refine history bound to a Project.

One row per project. `messages_json` is a list of LangChain message
dicts; the agent's checkpointer-side state lives separately (we'll
hook AsyncPostgresSaver in step 8 for richer persistence). For now
this gives the FE a single source of truth to render the chat panel.
"""

from __future__ import annotations

import uuid
from typing import TYPE_CHECKING, Any

from sqlalchemy import ForeignKey, text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from vizz_api.models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from vizz_api.models.project import Project


class Conversation(Base, TimestampMixin):
    __tablename__ = "conversations"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    project_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    messages_json: Mapped[list[dict[str, Any]]] = mapped_column(
        JSONB, nullable=False, default=list
    )

    project: Mapped["Project"] = relationship(back_populates="conversation")

    def __repr__(self) -> str:
        return f"Conversation(project_id={self.project_id!r})"
