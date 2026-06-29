"""Request / response schemas for the generations endpoints."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field

from vizz_api.scene_ir import AspectRatio


class CreateGenerationRequest(BaseModel):
    """POST /generations body."""

    story: str = Field(min_length=4, max_length=8000)
    persona: str | None = Field(
        default=None,
        description='Optional persona slug — e.g. "teacher", "founder", "social_creator".',
    )
    aspect_ratio: AspectRatio = AspectRatio.LANDSCAPE
    project_id: uuid.UUID | None = Field(
        default=None,
        description="Existing project to attach to. If None, a new project is created.",
    )
    project_title: str | None = Field(
        default=None,
        description="Title for a new project. Ignored if project_id is given.",
    )
    brand_kit_id: uuid.UUID | None = Field(
        default=None,
        description="Optional brand kit id to skin the IR. Agent calls apply_brand_kit when set.",
    )


class CreateGenerationResponse(BaseModel):
    project_id: uuid.UUID
    generation_id: uuid.UUID
    status: str
    engine: str | None
    scene_ir: dict[str, Any] | None
    agent_messages: list[dict[str, Any]]


class RefineGenerationRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)


class GetGenerationResponse(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    engine: str
    status: str
    scene_ir_version: int
    scene_ir: dict[str, Any] | None
    preview_url: str | None
    final_url: str | None
    preview_gif_url: str | None = None
    final_gif_url: str | None = None
    history_depth: int = 0
    error_message: str | None
    created_at: datetime
    updated_at: datetime
