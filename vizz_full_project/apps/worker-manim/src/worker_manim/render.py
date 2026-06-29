"""Run Manim as a subprocess and return the resulting MP4 path.

We don't import manim inside the worker process — keep the
generated Scene file isolated so any user-content rendering bug
can't kill our consumer loop.
"""

from __future__ import annotations

import asyncio
import logging
import shutil
import tempfile
from pathlib import Path

from worker_manim.ir_to_manim import compile_ir_to_manim, resolution_for

logger = logging.getLogger("vizz.worker.render")


async def render_scene_ir(
    *,
    scene_ir: dict,
    quality: str,
) -> Path:
    """Compile + render the Scene IR to an MP4.

    Returns the local path of the produced file. Caller is responsible
    for uploading and cleaning up.

    Raises if Manim exits non-zero.
    """
    aspect = scene_ir.get("aspect_ratio", "16:9")
    width, height = resolution_for(aspect, quality)
    fps = 24 if quality == "preview" else 30
    workdir = Path(tempfile.mkdtemp(prefix="vizz-render-"))
    scene_file = workdir / "vizz_scene.py"
    media_dir = workdir / "media"
    scene_file.write_text(compile_ir_to_manim(scene_ir), encoding="utf-8")

    cmd = [
        "manim",
        "render",
        "--media_dir", str(media_dir),
        "--resolution", f"{width},{height}",
        "--fps", str(fps),
        "--format", "mp4",
        "--output_file", "out",
        "--disable_caching",
        str(scene_file),
        "VizzScene",
    ]
    logger.info("render: launching manim cmd=%s", " ".join(cmd))
    proc = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.STDOUT,
        cwd=str(workdir),
    )
    out_bytes, _ = await proc.communicate()
    stdout = out_bytes.decode("utf-8", errors="replace")
    if proc.returncode != 0:
        # leak the workdir for debugging
        logger.error("render: manim failed rc=%s\n%s", proc.returncode, stdout)
        raise RuntimeError(
            f"manim exited with rc={proc.returncode}\n{stdout[-2000:]}"
        )
    logger.debug("render: manim stdout tail:\n%s", stdout[-1000:])

    # Manim writes to: media/videos/<module>/<HxWp{fps}>/out.mp4
    mp4_candidates = list(media_dir.rglob("out.mp4"))
    if not mp4_candidates:
        raise RuntimeError(
            f"render: no out.mp4 found under {media_dir}; "
            f"workdir contents = {list(workdir.rglob('*'))[:50]}"
        )
    mp4_path = mp4_candidates[0]
    # Move it to a stable temp location, then nuke the workdir.
    persistent = Path(tempfile.mkdtemp(prefix="vizz-result-")) / "out.mp4"
    shutil.move(str(mp4_path), str(persistent))
    shutil.rmtree(workdir, ignore_errors=True)
    logger.info("render: produced %s (%d bytes)", persistent, persistent.stat().st_size)
    return persistent
