"""Brand kit request / response schemas."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, Field

HEX_COLOR_RE = r"^#[0-9A-Fa-f]{6}$"


class BrandColors(BaseModel):
    """A minimal palette enough to skin the IR end-to-end."""

    primary: str = Field(pattern=HEX_COLOR_RE, description='e.g. "#0F1116"')
    accent: str = Field(pattern=HEX_COLOR_RE, description='e.g. "#7C7BFF"')
    background: str = Field(pattern=HEX_COLOR_RE, description='IR background')
    foreground: str = Field(pattern=HEX_COLOR_RE, description='primary text')


class BrandFonts(BaseModel):
    """Font-family strings (CSS-compatible). The compiler maps these to
    Manim / Remotion font configs at render time."""

    heading: str = Field(min_length=1, max_length=120)
    body: str = Field(min_length=1, max_length=120)


class BrandKitCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    colors: BrandColors
    fonts: BrandFonts
    logo_url: str | None = Field(default=None, max_length=1024)


class BrandKitUpdate(BaseModel):
    """All fields optional — PATCH semantics."""

    name: str | None = Field(default=None, min_length=1, max_length=120)
    colors: BrandColors | None = None
    fonts: BrandFonts | None = None
    logo_url: str | None = Field(default=None, max_length=1024)


class BrandKitOut(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    name: str
    colors: BrandColors
    fonts: BrandFonts
    logo_url: str | None
    created_at: datetime
    updated_at: datetime
