"""Scene IR v1 — text + visual blocks.

Each Scene holds a list of `ContentBlock`s. ContentBlock is a Pydantic
discriminated union so the agent picks the right *kind* of block for
the content (a big stat, a list, a quote, a comparison, code, a row of
metrics, or plain text). The Remotion renderer dispatches each kind to
its own polished React component.

Backward compatible: any old IR with text-only blocks still validates.
"""

from __future__ import annotations

from enum import Enum
from typing import Annotated, Literal, Union

from pydantic import BaseModel, Field


class AspectRatio(str, Enum):
    SQUARE = "1:1"
    LANDSCAPE = "16:9"
    PORTRAIT = "9:16"
    SOCIAL_CARD = "4:5"


class TextRole(str, Enum):
    TITLE = "title"
    SUBTITLE = "subtitle"
    BODY = "body"
    CAPTION = "caption"


class TextEnter(str, Enum):
    FADE = "fade"
    SLIDE_UP = "slide-up"
    SLIDE_DOWN = "slide-down"
    SCALE_IN = "scale-in"


class TextAlign(str, Enum):
    LEFT = "left"
    CENTER = "center"
    RIGHT = "right"


class ChangeDirection(str, Enum):
    UP = "up"
    DOWN = "down"
    FLAT = "flat"
    NONE = "none"


class ListStyle(str, Enum):
    NUMBERED = "numbered"
    BULLETED = "bulleted"
    CHECKED = "checked"


# ─── block types ─────────────────────────────────────────────


class TextBlock(BaseModel):
    """A single piece of text. Use for titles/subtitles/body lines."""

    kind: Literal["text"] = "text"
    text: str = Field(min_length=1, max_length=400)
    role: TextRole = TextRole.BODY
    enter: TextEnter = TextEnter.FADE
    align: TextAlign = TextAlign.CENTER


class StatBlock(BaseModel):
    """A single big number you want to celebrate.

    Example: value="$262k", label="by age 65". The value displays huge,
    the label sits underneath in small caps.
    """

    kind: Literal["stat"] = "stat"
    value: str = Field(min_length=1, max_length=24)
    label: str = Field(min_length=1, max_length=120)
    change: ChangeDirection = ChangeDirection.NONE
    enter: TextEnter = TextEnter.FADE


class ListItem(BaseModel):
    label: str = Field(min_length=1, max_length=120)
    body: str | None = Field(default=None, max_length=200)


class ListBlock(BaseModel):
    """Ordered/unordered/checked list. Use for "3 tips", "5 steps", etc."""

    kind: Literal["list"] = "list"
    items: list[ListItem] = Field(min_length=1, max_length=6)
    style: ListStyle = ListStyle.NUMBERED


class QuoteBlock(BaseModel):
    """A featured quote. Big serif italic; optional attribution."""

    kind: Literal["quote"] = "quote"
    text: str = Field(min_length=1, max_length=400)
    attribution: str | None = Field(default=None, max_length=120)


class ComparisonColumn(BaseModel):
    title: str = Field(min_length=1, max_length=60)
    items: list[str] = Field(min_length=1, max_length=5)


class ComparisonBlock(BaseModel):
    """Two-column side-by-side. X vs Y, before vs after, myth vs truth."""

    kind: Literal["comparison"] = "comparison"
    left: ComparisonColumn
    right: ComparisonColumn
    verdict: str | None = Field(default=None, max_length=200)


class CodeBlock(BaseModel):
    """Monospace code block. Use sparingly — only for actual code."""

    kind: Literal["code"] = "code"
    language: str = Field(default="text", max_length=24)
    source: str = Field(min_length=1, max_length=1200)


class Metric(BaseModel):
    value: str = Field(min_length=1, max_length=24)
    label: str = Field(min_length=1, max_length=60)


class MetricRowBlock(BaseModel):
    """2–4 stats in a single horizontal row. KPI snapshots."""

    kind: Literal["metric_row"] = "metric_row"
    metrics: list[Metric] = Field(min_length=2, max_length=4)


# ─── visual blocks (Manim) ───────────────────────────────────


class EquationBlock(BaseModel):
    """A LaTeX-rendered mathematical equation.

    Use when the content has a real formula. Manim renders this via
    MathTex — proper math typography (integrals, fractions, Greek
    letters, subscripts/superscripts). Remotion falls back to plain
    text styling.

    `tex` is the LaTeX source WITHOUT surrounding $...$ delimiters.
    Examples:
      - "\\theta_{new} = \\theta - \\eta \\cdot \\nabla L(\\theta)"
      - "R = \\frac{v^2 \\sin(2\\theta)}{g}"
      - "A = P (1 + r)^t"
      - "L(\\theta) = (\\theta - 5)^2"
    """

    kind: Literal["equation"] = "equation"
    tex: str = Field(min_length=1, max_length=600)
    caption: str | None = Field(default=None, max_length=200)


class PlotPoint(BaseModel):
    x: float
    y: float
    label: str | None = Field(default=None, max_length=60)


class PlotBlock(BaseModel):
    """A 2D plot with optional highlighted points.

    Use when the content involves a curve worth seeing:
      - a loss function with gradient-descent steps
      - a projectile parabola
      - a compound-interest growth curve
      - a pH titration curve
      - any function-of-x worth plotting

    The agent supplies `curve` as a list of (x, y) samples. Manim
    draws a smooth interpolation through them, labels the axes, and
    places dots at each `highlight` point with its label.

    Provide ENOUGH curve points (15–80) to make the shape clear. For
    gradient descent on L(θ) = (θ − 5)², sample θ from −2 to 12 in
    steps of 0.5 → 28 points. Then add highlights at each gradient
    step so the descending path is visible.
    """

    kind: Literal["plot"] = "plot"
    title: str | None = Field(default=None, max_length=120)
    x_label: str = Field(default="x", max_length=40)
    y_label: str = Field(default="y", max_length=40)
    curve: list[PlotPoint] = Field(min_length=2, max_length=200)
    highlights: list[PlotPoint] = Field(default_factory=list, max_length=20)


ContentBlock = Annotated[
    Union[
        TextBlock,
        StatBlock,
        ListBlock,
        QuoteBlock,
        ComparisonBlock,
        CodeBlock,
        MetricRowBlock,
        EquationBlock,
        PlotBlock,
    ],
    Field(discriminator="kind"),
]


# ─── scene + document ────────────────────────────────────────


class BackgroundSpec(BaseModel):
    """Solid background. Gradients can come later."""

    kind: Literal["solid"] = "solid"
    color: str = Field(default="#0f1116", pattern=r"^#[0-9A-Fa-f]{6}$")


class Scene(BaseModel):
    """One scene with 1–4 blocks of any kind."""

    id: str = Field(min_length=1, max_length=64, description="Short slug.")
    duration_sec: float = Field(ge=0.5, le=30.0)
    blocks: list[ContentBlock] = Field(min_length=1, max_length=4)


class SceneIRv1(BaseModel):
    """The full Scene IR v1 document."""

    version: Literal[1] = 1
    title: str = Field(min_length=1, max_length=200)
    aspect_ratio: AspectRatio = AspectRatio.LANDSCAPE
    background: BackgroundSpec = Field(default_factory=BackgroundSpec)
    scenes: list[Scene] = Field(min_length=1, max_length=20)

    @property
    def total_duration_sec(self) -> float:
        return sum(s.duration_sec for s in self.scenes)
