"""Typed Scene IR mutation operations.

A discriminated union over the small set of edits the agent actually
needs to make in response to a user refinement ("slow scene 2 by half",
"make the title green", "add a CTA scene"). Every op is a Pydantic
model — bad shapes are rejected before any state changes.

Ops are pure data; `apply.py` is the only place they get executed.
"""

from __future__ import annotations

from typing import Annotated, Literal, Union

from pydantic import BaseModel, Field

from vizz_api.scene_ir.v1 import (
    AspectRatio,
    Scene,
    TextAlign,
    TextBlock,
    TextEnter,
    TextRole,
)

# ─── document-level ops ──────────────────────────────────────


class SetTitleOp(BaseModel):
    kind: Literal["set_title"] = "set_title"
    title: str = Field(min_length=1, max_length=200)


class SetAspectRatioOp(BaseModel):
    kind: Literal["set_aspect_ratio"] = "set_aspect_ratio"
    aspect_ratio: AspectRatio


class SetBackgroundOp(BaseModel):
    kind: Literal["set_background"] = "set_background"
    color: str = Field(pattern=r"^#[0-9A-Fa-f]{6}$")


# ─── scene-level ops ─────────────────────────────────────────


class AddSceneOp(BaseModel):
    kind: Literal["add_scene"] = "add_scene"
    scene: Scene
    # If `after_id` is None, append to the end.
    # If "start", insert at index 0.
    after_id: str | None = None


class RemoveSceneOp(BaseModel):
    kind: Literal["remove_scene"] = "remove_scene"
    scene_id: str


class UpdateSceneOp(BaseModel):
    """Patch one or more top-level scene fields. Leave None to skip."""

    kind: Literal["update_scene"] = "update_scene"
    scene_id: str
    duration_sec: float | None = Field(default=None, ge=0.5, le=30.0)
    new_id: str | None = Field(default=None, min_length=1, max_length=64)


class ReorderScenesOp(BaseModel):
    """Reorder by giving every scene id in the desired order."""

    kind: Literal["reorder_scenes"] = "reorder_scenes"
    order: list[str] = Field(min_length=1)


# ─── block-level ops ─────────────────────────────────────────


class AddBlockOp(BaseModel):
    kind: Literal["add_block"] = "add_block"
    scene_id: str
    block: TextBlock
    # None = append to the end of the scene's blocks
    index: int | None = Field(default=None, ge=0)


class RemoveBlockOp(BaseModel):
    kind: Literal["remove_block"] = "remove_block"
    scene_id: str
    block_index: int = Field(ge=0)


class UpdateBlockOp(BaseModel):
    """Patch one or more text-block fields. Leave None to skip."""

    kind: Literal["update_block"] = "update_block"
    scene_id: str
    block_index: int = Field(ge=0)
    text: str | None = Field(default=None, min_length=1, max_length=400)
    role: TextRole | None = None
    enter: TextEnter | None = None
    align: TextAlign | None = None


# ─── discriminated union ─────────────────────────────────────

SceneIROp = Annotated[
    Union[
        SetTitleOp,
        SetAspectRatioOp,
        SetBackgroundOp,
        AddSceneOp,
        RemoveSceneOp,
        UpdateSceneOp,
        ReorderScenesOp,
        AddBlockOp,
        RemoveBlockOp,
        UpdateBlockOp,
    ],
    Field(discriminator="kind"),
]
