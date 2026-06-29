"""User account.

Auth comes later. For now we seed one dev user and stamp every
record with its id. The columns/relationships are wired so adding
auth later is a middleware change — not a schema migration.
"""

from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import String, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from vizz_api.models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from vizz_api.models.brand_kit import BrandKit
    from vizz_api.models.project import Project


# Fixed UUID for the seeded dev user — referenced across the codebase.
DEV_USER_ID = uuid.UUID("00000000-0000-0000-0000-000000000001")


class User(Base, TimestampMixin):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    email: Mapped[str | None] = mapped_column(String(255), unique=True, nullable=True)
    display_name: Mapped[str | None] = mapped_column(String(255), nullable=True)

    projects: Mapped[list["Project"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    brand_kits: Mapped[list["BrandKit"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"User(id={self.id!r}, email={self.email!r})"
