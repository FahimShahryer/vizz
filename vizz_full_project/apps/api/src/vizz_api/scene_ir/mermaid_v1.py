"""Mermaid IR v1 — diagram-only generations.

A generation whose `engine == "mermaid"` stores this shape in the same
`scene_ir_json` column. The renderer (`worker-mermaid`) reads
`scene_ir["mermaid"]` and compiles it to a PNG.

We re-use the JSONB column rather than adding a new one so the
`engine` column stays the single source of truth for "which renderer
does this row belong to".
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class MermaidIRv1(BaseModel):
    """A Mermaid diagram document."""

    kind: Literal["mermaid"] = "mermaid"
    version: Literal[1] = 1
    title: str = Field(min_length=1, max_length=200)
    # Raw Mermaid source. The LLM writes this; we render it.
    mermaid: str = Field(min_length=8, max_length=10_000)
    # Mermaid theme; affects node/edge colors.
    theme: Literal["default", "dark", "forest", "neutral", "base"] = "dark"
    # Hex background passed to mmdc via -b
    background: str = Field(default="#0f1116", pattern=r"^#[0-9A-Fa-f]{6}$")
