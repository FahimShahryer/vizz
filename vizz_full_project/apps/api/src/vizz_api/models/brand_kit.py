"""Brand kit — colors / fonts / logo applied automatically to a user's renders."""

from __future__ import annotations

import uuid
from typing import TYPE_CHECKING, Any

from sqlalchemy import ForeignKey, String, text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from vizz_api.models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from vizz_api.models.user import User


class BrandKit(Base, TimestampMixin):
    __tablename__ = "brand_kits"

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
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    # Free-form palette / typography JSON; structure validated at the API
    # boundary by a Pydantic model (defined in step 4+).
    colors: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)
    fonts: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)
    logo_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)

    user: Mapped["User"] = relationship(back_populates="brand_kits")

    def __repr__(self) -> str:
        return f"BrandKit(id={self.id!r}, name={self.name!r})"
