"""Asset — any file the project owns in object storage.

Distinct from generation `preview_url` / `final_url` because users may
upload assets (brand logo, voiceover, reference image) that are not
themselves a generation output.
"""

from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, String, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from vizz_api.models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from vizz_api.models.project import Project


class Asset(Base, TimestampMixin):
    __tablename__ = "assets"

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
    kind: Mapped[str] = mapped_column(String(32), nullable=False)  # logo, voiceover, ref, render, ...
    storage_key: Mapped[str] = mapped_column(String(1024), nullable=False)
    url: Mapped[str | None] = mapped_column(String(1024), nullable=True)

    project: Mapped["Project"] = relationship(back_populates="assets")

    def __repr__(self) -> str:
        return f"Asset(kind={self.kind!r}, key={self.storage_key!r})"
