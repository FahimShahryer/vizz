"""Scene IR — canonical Pydantic schema for an animation.

Engine-agnostic: the same IR can compile to Remotion TSX or Manim
Python (or, later, Mermaid). The agent never edits engine code —
it manipulates this IR.

Versioned: v1 is the starting schema. Bumping to v2 will require
a Generation row's `scene_ir_version` column to match.
"""

from vizz_api.scene_ir.apply import OpError, apply_ops
from vizz_api.scene_ir.mermaid_v1 import MermaidIRv1
from vizz_api.scene_ir.ops import (
    AddBlockOp,
    AddSceneOp,
    RemoveBlockOp,
    RemoveSceneOp,
    ReorderScenesOp,
    SceneIROp,
    SetAspectRatioOp,
    SetBackgroundOp,
    SetTitleOp,
    UpdateBlockOp,
    UpdateSceneOp,
)
from vizz_api.scene_ir.v1 import (
    AspectRatio,
    BackgroundSpec,
    EquationBlock,
    PlotBlock,
    PlotPoint,
    Scene,
    SceneIRv1,
    TextAlign,
    TextBlock,
    TextEnter,
    TextRole,
)

__all__ = [
    "MermaidIRv1",
    "SceneIRv1",
    "Scene",
    "TextBlock",
    "BackgroundSpec",
    "AspectRatio",
    "TextRole",
    "TextEnter",
    "TextAlign",
    "apply_ops",
    "OpError",
    "SceneIROp",
    "SetTitleOp",
    "SetAspectRatioOp",
    "SetBackgroundOp",
    "AddSceneOp",
    "RemoveSceneOp",
    "UpdateSceneOp",
    "ReorderScenesOp",
    "AddBlockOp",
    "RemoveBlockOp",
    "UpdateBlockOp",
    "EquationBlock",
    "PlotBlock",
    "PlotPoint",
]
