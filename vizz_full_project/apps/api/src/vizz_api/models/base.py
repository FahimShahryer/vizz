"""Shared declarative Base + common mixins."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, func
from sqlalchemy.ext.asyncio import AsyncAttrs
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(AsyncAttrs, DeclarativeBase):
    """Async-aware declarative base.

    `AsyncAttrs` lets us reach for relationships via `obj.awaitable_attrs.thing`
    inside async code without explicit eager-loading every time.
    """


class TimestampMixin:
    """Adds `created_at` and `updated_at` (timezone-aware) to a model."""

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
