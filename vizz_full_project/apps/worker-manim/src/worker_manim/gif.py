"""MP4 → GIF conversion via ffmpeg's two-pass palette workflow."""

from __future__ import annotations

import asyncio
import logging
import tempfile
from pathlib import Path

logger = logging.getLogger("vizz.worker.gif")


async def mp4_to_gif(mp4_path: Path, quality: str = "preview") -> Path:
    """Generate a high-quality GIF from an MP4 using ffmpeg.

    Two passes: palette generation, then palette use with bayer dithering.
    Returns the path to the produced .gif. Caller owns deletion.
    """
    workdir = Path(tempfile.mkdtemp(prefix="vizz-gif-"))
    palette = workdir / "palette.png"
    gif = workdir / "out.gif"

    fps = 24 if quality == "final" else 15
    width = 1080 if quality == "final" else 720
    filters = f"fps={fps},scale={width}:-1:flags=lanczos"

    await _run([
        "ffmpeg", "-y", "-i", str(mp4_path),
        "-vf", f"{filters},palettegen=stats_mode=diff",
        str(palette),
    ])
    await _run([
        "ffmpeg", "-y", "-i", str(mp4_path), "-i", str(palette),
        "-lavfi",
        f"{filters} [x]; [x][1:v] paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle",
        str(gif),
    ])
    try:
        palette.unlink(missing_ok=True)
    except Exception:  # noqa: BLE001
        pass
    return gif


async def _run(cmd: list[str]) -> None:
    proc = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.STDOUT,
    )
    out, _ = await proc.communicate()
    if proc.returncode != 0:
        raise RuntimeError(
            f"ffmpeg exited {proc.returncode}\n{out.decode('utf-8', 'replace')[-2000:]}"
        )
