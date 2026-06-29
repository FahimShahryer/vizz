"""Worker entrypoint — real renderer (step 6)."""

from __future__ import annotations

import asyncio
import json
import logging
import signal
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from redis.asyncio import Redis
from redis.asyncio import from_url as redis_from_url

from worker_manim import db as worker_db
from worker_manim.config import settings
from worker_manim.consumer import StreamConsumer
from worker_manim.gif import mp4_to_gif
from worker_manim.queue_models import GROUP_MANIM, STREAM_RENDER, RenderJob
from worker_manim.render import render_scene_ir
from worker_manim.storage import upload_gif, upload_render

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
logger = logging.getLogger("vizz.worker.manim")


# Holds a ref to the shared redis client created in main(); set in main().
_redis_ref: Redis | None = None


async def _publish_event(generation_id: str, kind: str, data: dict[str, Any]) -> None:
    """Publish a render-lifecycle event for the SSE channel."""
    if _redis_ref is None:
        return
    payload = json.dumps(
        {
            "kind": kind,
            "ts": datetime.now(timezone.utc).isoformat(),
            "data": data,
        },
        default=str,
    )
    try:
        await _redis_ref.publish(f"vizz:events:{generation_id}", payload)
    except Exception:  # noqa: BLE001
        logger.warning("publish_event failed gen=%s kind=%s", generation_id, kind, exc_info=True)


async def handle_job(job: RenderJob) -> None:
    # Only handle our engine. Other workers will handle theirs.
    if job.engine != "manim":
        logger.info("skip non-manim job (engine=%s)", job.engine)
        return

    if job.dry_run:
        logger.info(
            "dry-run: would render gen=%s quality=%s scenes=%d",
            job.generation_id, job.quality, len(job.scene_ir.get("scenes", [])),
        )
        return

    gen_id = job.generation_id
    quality = job.quality.value if hasattr(job.quality, "value") else str(job.quality)

    await worker_db.mark_rendering(settings.database_url, gen_id)
    await _publish_event(str(gen_id), "render_started",
                          {"engine": "manim", "quality": quality})
    try:
        mp4_path: Path = await render_scene_ir(
            scene_ir=job.scene_ir, quality=quality
        )
        url = upload_render(
            local_path=mp4_path,
            generation_id=str(gen_id),
            quality=quality,
        )

        # Best-effort GIF: failure here doesn't fail the render.
        gif_url: str | None = None
        try:
            gif_path = await mp4_to_gif(mp4_path, quality)
            gif_url = upload_gif(
                local_path=gif_path,
                generation_id=str(gen_id),
                quality=quality,
            )
            try:
                gif_path.unlink(missing_ok=True)
                gif_path.parent.rmdir()
            except Exception:  # noqa: BLE001
                pass
        except Exception:  # noqa: BLE001
            logger.warning("gif conversion failed gen=%s (continuing)", gen_id, exc_info=True)

        await worker_db.mark_done(
            settings.database_url,
            generation_id=gen_id,
            quality=quality,
            url=url,
            gif_url=gif_url,
        )
        await _publish_event(
            str(gen_id), "render_done",
            {"engine": "manim", "quality": quality, "url": url, "gif_url": gif_url},
        )
        try:
            mp4_path.unlink(missing_ok=True)
            mp4_path.parent.rmdir()
        except Exception:  # noqa: BLE001
            pass
        logger.info("render+upload done gen=%s url=%s gif=%s", gen_id, url, gif_url)
    except Exception as exc:  # noqa: BLE001
        logger.exception("render failed gen=%s", gen_id)
        err_msg = f"{type(exc).__name__}: {exc}"
        await worker_db.mark_failed(
            settings.database_url,
            generation_id=gen_id,
            error_message=err_msg,
        )
        await _publish_event(
            str(gen_id), "render_failed",
            {"engine": "manim", "error": err_msg},
        )
        raise


async def main() -> None:
    global _redis_ref
    redis = redis_from_url(
        settings.redis_url,
        encoding="utf-8",
        decode_responses=True,
    )
    _redis_ref = redis
    consumer = StreamConsumer(
        redis=redis,
        stream=STREAM_RENDER,
        group=GROUP_MANIM,
        consumer_name=settings.worker_consumer_name,
    )

    stop = asyncio.Event()
    loop = asyncio.get_running_loop()

    def _request_stop() -> None:
        logger.info("worker: shutdown signal received")
        stop.set()

    for sig in (signal.SIGINT, signal.SIGTERM):
        try:
            loop.add_signal_handler(sig, _request_stop)
        except NotImplementedError:
            pass

    consumer_task = asyncio.create_task(consumer.run(handle_job))
    stop_task = asyncio.create_task(stop.wait())
    try:
        await asyncio.wait(
            {consumer_task, stop_task},
            return_when=asyncio.FIRST_COMPLETED,
        )
    finally:
        consumer_task.cancel()
        try:
            await consumer_task
        except (asyncio.CancelledError, Exception):  # noqa: BLE001
            pass
        await redis.aclose()
        logger.info("worker: closed")


if __name__ == "__main__":
    asyncio.run(main())
