"""Apply typed Scene IR ops to an IR document.

Transactional: works on a deep copy and re-validates the final result
against `SceneIRv1`, so if any op produces an invalid state we raise
`OpError` and the caller keeps the previous IR.
"""

from __future__ import annotations

from typing import Iterable

from pydantic import ValidationError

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
from vizz_api.scene_ir.v1 import BackgroundSpec, SceneIRv1


class OpError(ValueError):
    """Raised when an op references something that doesn't exist or
    would leave the document invalid."""


# ─── helpers ─────────────────────────────────────────────────


def _find_scene_index(ir: SceneIRv1, scene_id: str) -> int:
    for i, s in enumerate(ir.scenes):
        if s.id == scene_id:
            return i
    raise OpError(f"scene_id {scene_id!r} not found")


def _scene_id_set(ir: SceneIRv1) -> set[str]:
    return {s.id for s in ir.scenes}


# ─── op handlers ─────────────────────────────────────────────


def _apply_one(ir: SceneIRv1, op: SceneIROp) -> SceneIRv1:
    if isinstance(op, SetTitleOp):
        ir.title = op.title
        return ir

    if isinstance(op, SetAspectRatioOp):
        ir.aspect_ratio = op.aspect_ratio
        return ir

    if isinstance(op, SetBackgroundOp):
        ir.background = BackgroundSpec(kind="solid", color=op.color)
        return ir

    if isinstance(op, AddSceneOp):
        if op.scene.id in _scene_id_set(ir):
            raise OpError(f"duplicate scene_id {op.scene.id!r}")
        if op.after_id is None:
            ir.scenes.append(op.scene)
        elif op.after_id == "start":
            ir.scenes.insert(0, op.scene)
        else:
            i = _find_scene_index(ir, op.after_id)
            ir.scenes.insert(i + 1, op.scene)
        return ir

    if isinstance(op, RemoveSceneOp):
        i = _find_scene_index(ir, op.scene_id)
        if len(ir.scenes) == 1:
            raise OpError("cannot remove the last remaining scene")
        del ir.scenes[i]
        return ir

    if isinstance(op, UpdateSceneOp):
        i = _find_scene_index(ir, op.scene_id)
        scene = ir.scenes[i]
        if op.duration_sec is not None:
            scene.duration_sec = op.duration_sec
        if op.new_id is not None and op.new_id != scene.id:
            if op.new_id in _scene_id_set(ir):
                raise OpError(f"duplicate scene_id {op.new_id!r}")
            scene.id = op.new_id
        return ir

    if isinstance(op, ReorderScenesOp):
        current = _scene_id_set(ir)
        if set(op.order) != current:
            raise OpError(
                f"reorder_scenes order must contain exactly the existing ids "
                f"(missing={current - set(op.order)}, extra={set(op.order) - current})"
            )
        if len(op.order) != len(set(op.order)):
            raise OpError("reorder_scenes order must have no duplicates")
        by_id = {s.id: s for s in ir.scenes}
        ir.scenes = [by_id[sid] for sid in op.order]
        return ir

    if isinstance(op, AddBlockOp):
        i = _find_scene_index(ir, op.scene_id)
        blocks = ir.scenes[i].blocks
        if len(blocks) >= 6:
            raise OpError("scene already has the maximum of 6 blocks")
        if op.index is None:
            blocks.append(op.block)
        else:
            if op.index > len(blocks):
                raise OpError(f"index {op.index} out of range (len={len(blocks)})")
            blocks.insert(op.index, op.block)
        return ir

    if isinstance(op, RemoveBlockOp):
        i = _find_scene_index(ir, op.scene_id)
        blocks = ir.scenes[i].blocks
        if op.block_index >= len(blocks):
            raise OpError(f"block_index {op.block_index} out of range")
        if len(blocks) == 1:
            raise OpError("cannot remove the last remaining block in a scene")
        del blocks[op.block_index]
        return ir

    if isinstance(op, UpdateBlockOp):
        i = _find_scene_index(ir, op.scene_id)
        blocks = ir.scenes[i].blocks
        if op.block_index >= len(blocks):
            raise OpError(f"block_index {op.block_index} out of range")
        block = blocks[op.block_index]
        if op.text is not None:
            block.text = op.text
        if op.role is not None:
            block.role = op.role
        if op.enter is not None:
            block.enter = op.enter
        if op.align is not None:
            block.align = op.align
        return ir

    raise OpError(f"unknown op type: {type(op).__name__}")


# ─── public entry point ──────────────────────────────────────


def apply_ops(ir: SceneIRv1, ops: Iterable[SceneIROp]) -> SceneIRv1:
    """Apply a batch of ops to a deep copy of `ir` and return the result.

    Transactional: raises `OpError` (or wraps `ValidationError`) if any
    op fails; the original `ir` is left untouched.
    """
    working = ir.model_copy(deep=True)
    for idx, op in enumerate(ops):
        try:
            working = _apply_one(working, op)
        except OpError:
            raise
        except Exception as exc:  # noqa: BLE001
            raise OpError(f"op {idx} ({type(op).__name__}) failed: {exc}") from exc

    # Final round-trip validation catches anything that violates
    # constraints (min scenes, hex color regex, etc.)
    try:
        return SceneIRv1.model_validate(working.model_dump())
    except ValidationError as exc:
        raise OpError(f"resulting IR failed validation: {exc.errors()}") from exc
