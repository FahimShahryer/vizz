"""Agent tools.

Step 8 expands the set:
  • pick_engine     — chooses remotion vs manim (DB row updated)
  • write_scene_ir  — commits typed Scene IR
  • enqueue_render  — publishes a render job; the worker picks it up
                       and the SSE channel pipes progress back to the FE

Every tool emits `tool_call` and `tool_result` events to the
generation's pub/sub channel so the FE sees the agent thinking.
"""

from __future__ import annotations

import json
import logging
import re
from typing import Any, Literal

from langchain.tools import ToolRuntime, tool
from pydantic import TypeAdapter, ValidationError
from sqlalchemy import update

from vizz_api.agent.context import AgentContext
from vizz_api.agent.events import publish_event
from vizz_api.models import BrandKit, Generation, GenerationStatus
from vizz_api.queue import QueuePublisher, RenderJob, RenderQuality
from vizz_api.scene_ir import MermaidIRv1, OpError, SceneIROp, SceneIRv1, apply_ops

# Reusable validator that turns the agent's raw op dicts into typed
# discriminated-union instances before we touch any state.
_OP_LIST_ADAPTER = TypeAdapter(list[SceneIROp])

logger = logging.getLogger("vizz.agent.tools")


# ─── pick_engine ─────────────────────────────────────────────
@tool
async def pick_engine(
    runtime: ToolRuntime[AgentContext],
    engine: Literal["remotion", "manim", "mermaid"],
    reason: str,
) -> str:
    """Choose the rendering engine for this generation.

    Pick `manim` when the content contains REAL MATH — formulas,
    equations, named functions, numerical examples that trace a curve,
    physics motion, finance growth, chemistry reactions, algorithms
    with measurable cost. Manim is the only engine that can:
      • render LaTeX-quality equations (`equation` block)
      • draw a 2D plotted curve on labeled axes with highlighted
        points (`plot` block)
      • combine those with explanatory text for full math explainers
    If you pick Manim, you MUST use `equation` and/or `plot` blocks in
    at least one scene — picking Manim and then emitting only text
    blocks defeats the point. Examples that demand Manim: "gradient
    descent", "projectile motion", "compound interest", "binary
    search complexity", "any chemistry titration", "explain
    derivatives", "Bayes' theorem", "Fourier series".

    Use `remotion` for storytelling and brand-driven content that
    lands with rich text alone: founder pitches, social listicles,
    marketing teasers, customer outcome stories, KPI rollups,
    before/after habit posts, pricing pages. Remotion has polished
    components for `stat`, `list`, `quote`, `comparison`, `code`, and
    `metric_row` blocks — but it canNOT render LaTeX or function
    plots, so don't pick it for math.

    Use `mermaid` for static diagrams: flowcharts, system
    architectures, sequence diagrams, ER diagrams, state machines,
    mindmaps. Output is a single PNG. Pick this when the user asks
    to "draw", "diagram", "chart out", "map", or asks for
    "architecture", "flow", "topology".

    Provide a one-sentence `reason` so the choice is auditable.
    """
    ctx = runtime.context
    await publish_event(
        ctx.redis, ctx.generation_id, "tool_call",
        {"tool": "pick_engine", "args": {"engine": engine, "reason": reason}},
    )
    async with ctx.db_session_factory() as session, session.begin():
        await session.execute(
            update(Generation)
            .where(Generation.id == ctx.generation_id)
            .values(engine=engine)
        )
    msg = f"engine set to '{engine}' for generation {ctx.generation_id}."
    await publish_event(
        ctx.redis, ctx.generation_id, "tool_result",
        {"tool": "pick_engine", "result": msg},
    )
    logger.info("pick_engine: gen=%s engine=%s", ctx.generation_id, engine)
    return msg


# ─── write_scene_ir ──────────────────────────────────────────
@tool
async def write_scene_ir(
    runtime: ToolRuntime[AgentContext],
    scene_ir: dict[str, Any],
) -> str:
    """Commit the canonical Scene IR for the current generation.

    A Scene IR is { version: 1, title, aspect_ratio, background: {kind: "solid", color: "#hex"}, scenes: [Scene] }.
    Each Scene is { id, duration_sec, blocks: [ContentBlock] }. A block
    has a `kind` field that picks the visual treatment. PICK THE RIGHT
    KIND FOR THE CONTENT — don't dump everything into text.

    BLOCK KINDS:

    • text     — a single piece of text. For titles/subtitles/body/caption.
       { kind:"text", text, role: title|subtitle|body|caption,
         enter: fade|slide-up|slide-down|scale-in, align: left|center|right }

    • stat     — ONE big number you want the viewer to feel ("$262k", "60%", "32 ATP").
       { kind:"stat", value:"$262k", label:"by age 65",
         change: up|down|flat|none, enter }

    • list     — 2–6 items the user is walking through ("3 tips", "5 steps", "4 reasons").
       { kind:"list", style: numbered|bulleted|checked,
         items: [{label:"...", body:"optional elaboration"}] }

    • quote    — a featured quotation. Big serif italic.
       { kind:"quote", text, attribution?: "Person Name" }

    • comparison — two columns side-by-side. X vs Y, before vs after, myth vs truth.
       { kind:"comparison",
         left:  { title:"Before", items:["...", "..."] },
         right: { title:"After",  items:["...", "..."] },
         verdict?: "...one closing line..." }

    • code     — monospace code block. Use only when the content is literally code.
       { kind:"code", language:"python", source:"..." }

    • metric_row — 2–4 stats in one row. KPI snapshots.
       { kind:"metric_row",
         metrics:[ {value:"60%", label:"faster"}, {value:"4x", label:"cheaper"} ] }

    • equation — A LaTeX-rendered formula. ONLY in Manim (Remotion shows
       a styled fallback). Use whenever the content has a real formula
       that earns its own scene. `tex` MUST be valid LaTeX math — use
       commands like \\theta, \\eta, \\nabla, \\cdot, \\frac, not literal
       Greek letters (θ) or Unicode math (∇, −, ×, ·).
       { kind:"equation",
         tex:"\\theta_{new} = \\theta - \\eta \\cdot \\nabla L(\\theta)",
         caption?: "The gradient descent update rule" }
       More examples: "R = \\frac{v^2 \\sin(2\\theta)}{g}",
       "A = P(1+r)^t", "L(\\theta) = (\\theta - 5)^2".
       The `caption` is plain text below the equation — it CAN contain
       Unicode (η, θ, →) since it renders via a regular text widget.

    • plot     — A 2D curve on labeled axes with optional highlighted
       points. ONLY in Manim. Use for any function worth seeing as a
       shape: a loss surface, a parabolic trajectory, an exponential
       growth curve, a sigmoid titration curve.
       { kind:"plot",
         title?:"Loss curve and descent steps",
         x_label:"\\theta", y_label:"L(\\theta)",
         curve:[{x:-2,y:49}, {x:-1.5,y:42.25}, ..., {x:12,y:49}],
         highlights:[{x:0,y:25,label:"start"},{x:2,y:9,label:"step 1"},
                     {x:3.2,y:3.24,label:"step 2"},...,{x:5,y:0,label:"min"}] }
       Sample 15–80 curve points so the shape is smooth. Use highlights
       for each step in an iterative process (gradient steps, key
       trajectory moments, characteristic curve features).
       IMPORTANT:
       • `x_label` and `y_label` are rendered as LaTeX math — use
         \\theta NOT θ, L(\\theta) NOT L(θ).
       • `title` is plain text — write it WITHOUT LaTeX (no \\theta,
         no ^2). "Loss curve and descent steps" is good; "L(\\theta) = (\\theta-5)^2"
         is bad as a title — put that in an `equation` block instead.
       • `highlights[].label` is plain text — keep labels short and
         Unicode-safe ("start", "step 1", "min"). Avoid LaTeX here.

    WHEN TO USE WHICH (the key rule — match block to content):
      - "Three tricks to stop procrastinating" → ONE `list` block, style=numbered.
        NOT three separate text blocks.
      - "$262k by age 65" → ONE `stat` block. NOT a title text block.
      - "Before vs After" → ONE `comparison` block. NOT two title scenes.
      - "60% faster, 4x cheaper, 2-day setup" → ONE `metric_row` block.
      - "The work you avoid is usually the work that matters" → `quote` block.
      - "θ_new = θ − η · ∇L(θ)" → `equation` block (Manim).
      - "L(θ) = (θ−5)² with descending points" → `plot` block (Manim).
      - Plain narrative or short titles → `text` block (still the workhorse).

    A scene can mix blocks: a short `text` title above a `list`, a `text`
    setup line above a `stat`. Aim for 1–3 blocks per scene; 4 is the max.

    Aim for 3–6 scenes overall. Pace them so each gets enough screen time.
    Returns a confirmation string on success or a VALIDATION_ERROR if the
    shape is wrong (fix and retry).
    """
    ctx = runtime.context
    await publish_event(
        ctx.redis, ctx.generation_id, "tool_call",
        {"tool": "write_scene_ir", "args": {"scene_count": len(scene_ir.get("scenes", []))}},
    )
    try:
        validated = SceneIRv1.model_validate(scene_ir)
    except ValidationError as exc:
        await publish_event(
            ctx.redis, ctx.generation_id, "tool_result",
            {"tool": "write_scene_ir", "result": "VALIDATION_ERROR"},
        )
        return f"VALIDATION_ERROR: {exc.errors()}"

    payload = json.loads(validated.model_dump_json())
    async with ctx.db_session_factory() as session, session.begin():
        await session.execute(
            update(Generation)
            .where(Generation.id == ctx.generation_id)
            .values(
                scene_ir_json=payload,
                scene_ir_version=validated.version,
                status=GenerationStatus.PLANNING.value,
            )
        )
    msg = (
        f"Scene IR saved. {len(validated.scenes)} scenes, "
        f"{validated.total_duration_sec:.1f}s total."
    )
    await publish_event(
        ctx.redis, ctx.generation_id, "tool_result",
        {"tool": "write_scene_ir", "result": msg},
    )
    logger.info("write_scene_ir: gen=%s scenes=%d", ctx.generation_id, len(validated.scenes))
    return msg


# ─── enqueue_render ──────────────────────────────────────────
@tool
async def enqueue_render(
    runtime: ToolRuntime[AgentContext],
    quality: Literal["preview", "final"] = "preview",
) -> str:
    """Hand off the current Scene IR to the render queue.

    Use `preview` (default) for fast iteration during conversational
    refinement. Use `final` when the user is happy and wants the
    high-quality export.

    Always call this AFTER pick_engine and write_scene_ir succeed.
    """
    ctx = runtime.context
    await publish_event(
        ctx.redis, ctx.generation_id, "tool_call",
        {"tool": "enqueue_render", "args": {"quality": quality}},
    )

    async with ctx.db_session_factory() as session:
        gen = await session.get(Generation, ctx.generation_id)
    if gen is None or gen.scene_ir_json is None:
        msg = "ERROR: Scene IR not yet written. Call write_scene_ir first."
        await publish_event(
            ctx.redis, ctx.generation_id, "tool_result",
            {"tool": "enqueue_render", "result": msg},
        )
        return msg

    job = RenderJob(
        generation_id=gen.id,
        project_id=gen.project_id,
        engine=gen.engine,  # type: ignore[arg-type]
        quality=RenderQuality(quality),
        scene_ir=gen.scene_ir_json,
        scene_ir_version=gen.scene_ir_version,
    )
    publisher = QueuePublisher(ctx.redis)
    msg_id = await publisher.publish(job)
    msg = f"Render enqueued (job={job.job_id}, queue_msg={msg_id}). Worker will start within seconds."
    await publish_event(
        ctx.redis, ctx.generation_id, "tool_result",
        {"tool": "enqueue_render", "result": msg, "job_id": str(job.job_id)},
    )
    logger.info("enqueue_render: gen=%s job=%s", ctx.generation_id, job.job_id)
    return msg


# ─── mutate_scene_ir ─────────────────────────────────────────
@tool
async def mutate_scene_ir(
    runtime: ToolRuntime[AgentContext],
    ops: list[dict[str, Any]],
) -> str:
    """Apply targeted edits to the current Scene IR.

    `ops` is a list of typed mutation operations. Each op has a `kind`
    discriminator. Supported kinds:

      • set_title          {kind, title}
      • set_aspect_ratio   {kind, aspect_ratio: "1:1"|"16:9"|"9:16"|"4:5"}
      • set_background     {kind, color: "#rrggbb"}
      • add_scene          {kind, scene: <Scene>, after_id?: "<scene_id>"|"start"|null}
      • remove_scene       {kind, scene_id}
      • update_scene       {kind, scene_id, duration_sec?, new_id?}
      • reorder_scenes     {kind, order: [scene_id, ...]}
      • add_block          {kind, scene_id, block: <TextBlock>, index?: int}
      • remove_block       {kind, scene_id, block_index: int}
      • update_block       {kind, scene_id, block_index, text?, role?, enter?, align?}

    A Scene is {id, duration_sec, blocks: [<TextBlock>]}.
    A TextBlock is {kind: "text", text, role, enter, align}.

    Apply the smallest set of ops that achieves what the user asked
    for. If the user says "slow scene 2 by half", emit one
    `update_scene` op against the right scene id — don't rewrite
    the whole IR.
    """
    ctx = runtime.context
    await publish_event(
        ctx.redis, ctx.generation_id, "tool_call",
        {"tool": "mutate_scene_ir", "args": {"op_count": len(ops)}},
    )

    # 1. Parse + validate the op envelopes
    try:
        typed_ops = _OP_LIST_ADAPTER.validate_python(ops)
    except ValidationError as exc:
        msg = f"VALIDATION_ERROR: {exc.errors()}"
        await publish_event(
            ctx.redis, ctx.generation_id, "tool_result",
            {"tool": "mutate_scene_ir", "result": "VALIDATION_ERROR"},
        )
        return msg

    # 2. Load current IR
    async with ctx.db_session_factory() as session:
        gen = await session.get(Generation, ctx.generation_id)
    if gen is None or gen.scene_ir_json is None:
        msg = "ERROR: no IR to mutate — call write_scene_ir first."
        await publish_event(
            ctx.redis, ctx.generation_id, "tool_result",
            {"tool": "mutate_scene_ir", "result": msg},
        )
        return msg
    ir = SceneIRv1.model_validate(gen.scene_ir_json)

    # 3. Apply transactionally
    try:
        new_ir = apply_ops(ir, typed_ops)
    except OpError as exc:
        msg = f"OP_ERROR: {exc}"
        await publish_event(
            ctx.redis, ctx.generation_id, "tool_result",
            {"tool": "mutate_scene_ir", "result": msg},
        )
        return msg

    # 4. Persist — push the previous IR onto the undo stack first.
    payload = json.loads(new_ir.model_dump_json())
    prev_payload = gen.scene_ir_json
    new_history = list(gen.scene_ir_history or []) + [prev_payload]
    async with ctx.db_session_factory() as session, session.begin():
        await session.execute(
            update(Generation)
            .where(Generation.id == ctx.generation_id)
            .values(
                scene_ir_json=payload,
                scene_ir_history=new_history,
                status=GenerationStatus.PLANNING.value,
            )
        )
    msg = (
        f"Applied {len(typed_ops)} op(s). "
        f"IR now has {len(new_ir.scenes)} scene(s), "
        f"{new_ir.total_duration_sec:.1f}s total."
    )
    await publish_event(
        ctx.redis, ctx.generation_id, "tool_result",
        {"tool": "mutate_scene_ir", "result": msg},
    )
    logger.info("mutate_scene_ir: gen=%s ops=%d", ctx.generation_id, len(typed_ops))
    return msg


# ─── apply_brand_kit ─────────────────────────────────────────
@tool
async def apply_brand_kit(runtime: ToolRuntime[AgentContext]) -> str:
    """Paint the current Scene IR with the user's selected brand kit.

    No args — the kit id lives in the agent's runtime context (set
    by the user at generation time). Loads the kit's palette and sets
    `background.color` on the current IR to the brand's background.

    Call this immediately after write_scene_ir / mutate_scene_ir IFF
    the runtime context has a brand_kit_id. If there's no kit id
    attached, this tool returns NO_BRAND_KIT and is a no-op.
    """
    ctx = runtime.context
    await publish_event(
        ctx.redis, ctx.generation_id, "tool_call",
        {"tool": "apply_brand_kit", "args": {}},
    )
    if ctx.brand_kit_id is None:
        msg = "NO_BRAND_KIT: no brand kit attached to this generation."
        await publish_event(
            ctx.redis, ctx.generation_id, "tool_result",
            {"tool": "apply_brand_kit", "result": msg},
        )
        return msg

    async with ctx.db_session_factory() as session:
        kit = await session.get(BrandKit, ctx.brand_kit_id)
        gen = await session.get(Generation, ctx.generation_id)
    if kit is None:
        msg = f"ERROR: brand kit {ctx.brand_kit_id} not found."
        await publish_event(
            ctx.redis, ctx.generation_id, "tool_result",
            {"tool": "apply_brand_kit", "result": msg},
        )
        return msg
    if gen is None or gen.scene_ir_json is None:
        msg = "ERROR: no IR to paint — call write_scene_ir first."
        await publish_event(
            ctx.redis, ctx.generation_id, "tool_result",
            {"tool": "apply_brand_kit", "result": msg},
        )
        return msg

    # Validate the kit's colors shape, then apply via a typed SetBackgroundOp.
    bg = (kit.colors or {}).get("background")
    if not isinstance(bg, str) or not bg.startswith("#"):
        msg = "ERROR: brand kit has no usable background color."
        await publish_event(
            ctx.redis, ctx.generation_id, "tool_result",
            {"tool": "apply_brand_kit", "result": msg},
        )
        return msg

    ir = SceneIRv1.model_validate(gen.scene_ir_json)
    from vizz_api.scene_ir import SetBackgroundOp  # local import: avoid cycle
    try:
        new_ir = apply_ops(ir, [SetBackgroundOp(color=bg)])
    except OpError as exc:
        msg = f"OP_ERROR: {exc}"
        await publish_event(
            ctx.redis, ctx.generation_id, "tool_result",
            {"tool": "apply_brand_kit", "result": msg},
        )
        return msg

    payload = json.loads(new_ir.model_dump_json())
    async with ctx.db_session_factory() as session, session.begin():
        await session.execute(
            update(Generation)
            .where(Generation.id == ctx.generation_id)
            .values(scene_ir_json=payload)
        )
    msg = (
        f"Applied brand kit {kit.name!r}: background -> {bg}."
    )
    await publish_event(
        ctx.redis, ctx.generation_id, "tool_result",
        {"tool": "apply_brand_kit", "result": msg, "brand_kit_id": str(kit.id)},
    )
    logger.info(
        "apply_brand_kit: gen=%s kit=%s bg=%s",
        ctx.generation_id, kit.id, bg,
    )
    return msg


# ─── write_diagram_ir (mermaid) ──────────────────────────────

_MERMAID_HEADERS = (
    "flowchart", "graph", "sequenceDiagram", "stateDiagram",
    "stateDiagram-v2", "erDiagram", "classDiagram", "mindmap",
    "journey", "gitGraph", "gantt", "pie", "requirementDiagram",
    "C4Context", "timeline", "quadrantChart", "sankey-beta",
)


def _validate_mermaid_syntax(source: str) -> str | None:
    """Best-effort pre-flight check against the high-frequency LLM
    mistakes that make mmdc bail.

    Returns an actionable error message if invalid, otherwise None.
    Designed to NOT false-positive on legal Mermaid — when uncertain it
    lets the source through to the renderer.
    """
    lines = source.strip().splitlines()
    if not lines:
        return "mermaid source is empty"

    # Find first non-comment, non-blank line — that's the header.
    header = next(
        (l.strip() for l in lines if l.strip() and not l.strip().startswith("%%")),
        "",
    )
    if not any(header.split(" ", 1)[0].startswith(h) for h in _MERMAID_HEADERS):
        return (
            f"first content line must be a diagram header like "
            f"'flowchart TD', 'sequenceDiagram', 'erDiagram', etc. — got: "
            f"{header[:80]!r}"
        )

    for i, raw in enumerate(lines, start=1):
        line = raw.strip()
        if not line or line.startswith("%%"):
            continue

        # Strip any "..."-quoted regions before bracket counting and
        # before scanning edge labels, so legitimately-quoted content
        # doesn't trip us up.
        without_strings = re.sub(r'"[^"]*"', "", line)

        # 1. Bare " inside edge label |...| — Mermaid's grammar treats
        #    it as a STR token and bails. Allow if the WHOLE label is
        #    itself a quoted string.
        for seg in re.findall(r"\|([^|]*)\|", line):
            stripped_seg = seg.strip()
            whole_quoted = (
                len(stripped_seg) >= 2
                and stripped_seg.startswith('"')
                and stripped_seg.endswith('"')
            )
            if not whole_quoted and '"' in seg:
                return (
                    f"line {i}: edge label `|{seg}|` contains an unescaped "
                    f'double quote. Either drop the quotes, or wrap the '
                    f'WHOLE label in quotes like '
                    f'`|"{seg.replace(chr(34), "")}"|`. '
                    f"Mermaid edge-label grammar can't parse a `\"` mid-label."
                )

        # 2. Unbalanced brackets on a single line. Multi-line labels
        #    aren't supported by Mermaid's flowchart grammar.
        for open_c, close_c in (("[", "]"), ("{", "}")):
            if without_strings.count(open_c) != without_strings.count(close_c):
                return (
                    f"line {i}: unbalanced `{open_c}`/`{close_c}` — every "
                    f"node label must open AND close on the same line. "
                    f"Offending line: {line[:120]!r}"
                )

    return None


@tool
async def write_diagram_ir(
    runtime: ToolRuntime[AgentContext],
    title: str,
    mermaid: str,
    theme: Literal["default", "dark", "forest", "neutral", "base"] = "dark",
    background: str = "#0f1116",
) -> str:
    """Commit a Mermaid diagram IR for the current generation.

    Use this when `pick_engine` chose "mermaid". Provide:

      • title:       short label for the diagram
      • mermaid:     full Mermaid source code (e.g. starts with
                     `flowchart LR`, `sequenceDiagram`, `classDiagram`,
                     `stateDiagram-v2`, `erDiagram`, `mindmap`, ...).
                     Keep it well-formed — the worker will fail to
                     render syntactically broken Mermaid.
      • theme:       Mermaid theme name; default "dark".
      • background:  hex background color (#rrggbb).
    """
    ctx = runtime.context
    await publish_event(
        ctx.redis, ctx.generation_id, "tool_call",
        {"tool": "write_diagram_ir", "args": {"title": title, "theme": theme}},
    )

    syntax_err = _validate_mermaid_syntax(mermaid)
    if syntax_err is not None:
        msg = f"VALIDATION_ERROR: {syntax_err}"
        await publish_event(
            ctx.redis, ctx.generation_id, "tool_result",
            {"tool": "write_diagram_ir", "result": "VALIDATION_ERROR",
             "error": syntax_err},
        )
        logger.info(
            "write_diagram_ir: mermaid syntax rejected gen=%s err=%s",
            ctx.generation_id, syntax_err,
        )
        return msg

    try:
        ir = MermaidIRv1(
            title=title, mermaid=mermaid, theme=theme, background=background,
        )
    except ValidationError as exc:
        msg = f"VALIDATION_ERROR: {exc.errors()}"
        await publish_event(
            ctx.redis, ctx.generation_id, "tool_result",
            {"tool": "write_diagram_ir", "result": "VALIDATION_ERROR"},
        )
        return msg

    payload = json.loads(ir.model_dump_json())
    # If we're overwriting an existing IR (edit / regenerate path),
    # push the previous one onto the undo stack first.
    async with ctx.db_session_factory() as session:
        existing = await session.get(Generation, ctx.generation_id)
    new_history = list((existing.scene_ir_history or []) if existing else [])
    if existing is not None and existing.scene_ir_json is not None:
        new_history.append(existing.scene_ir_json)

    async with ctx.db_session_factory() as session, session.begin():
        await session.execute(
            update(Generation)
            .where(Generation.id == ctx.generation_id)
            .values(
                scene_ir_json=payload,
                scene_ir_version=ir.version,
                scene_ir_history=new_history,
                status=GenerationStatus.PLANNING.value,
            )
        )
    msg = f"Mermaid diagram IR saved ({len(mermaid)} chars, theme={theme})."
    await publish_event(
        ctx.redis, ctx.generation_id, "tool_result",
        {"tool": "write_diagram_ir", "result": msg},
    )
    logger.info("write_diagram_ir: gen=%s chars=%d", ctx.generation_id, len(mermaid))
    return msg


# ─── tool sets per agent mode ────────────────────────────────

CREATE_TOOLS = [
    pick_engine, write_scene_ir, write_diagram_ir, apply_brand_kit, enqueue_render,
]
EDIT_TOOLS = [mutate_scene_ir, apply_brand_kit, enqueue_render]
# Diagram refinement uses write_diagram_ir to replace the whole mermaid
# source — diagrams are small enough that targeted ops aren't worth the
# extra surface area.
EDIT_DIAGRAM_TOOLS = [write_diagram_ir, apply_brand_kit, enqueue_render]
ALL_TOOLS = CREATE_TOOLS  # backwards-compat alias for the create path
