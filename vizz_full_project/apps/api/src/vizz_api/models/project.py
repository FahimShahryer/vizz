"""A project — a single Vizz story the user is working on.

A project owns N generations (multiple attempts / variants) and one
ongoing conversation (the refinement chat history).
"""

from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, String, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from vizz_api.models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from vizz_api.models.asset import Asset
    from vizz_api.models.conversation import Conversation
    from vizz_api.models.generation import Generation
    from vizz_api.models.user import User


class Project(Base, TimestampMixin):
    __tablename__ = "projects"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    # The persona the user picked at step 1 of the funnel (e.g. "teacher",
    # "social_creator", "founder", "diagram_only"). Free-form for now.
    persona: Mapped[str | None] = mapped_column(String(64), nullable=True)

    user: Mapped["User"] = relationship(back_populates="projects")
    generations: Mapped[list["Generation"]] = relationship(
        back_populates="project", cascade="all, delete-orphan"
    )
    conversation: Mapped["Conversation | None"] = relationship(
        back_populates="project", cascade="all, delete-orphan", uselist=False
    )
    assets: Mapped[list["Asset"]] = relationship(
        back_populates="project", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"Project(id={self.id!r}, title={self.title!r})"
