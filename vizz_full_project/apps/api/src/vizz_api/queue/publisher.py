"""Producer side of the render queue.

Uses Redis Streams (`XADD`) so a Node worker can consume the same
stream natively via `XREADGROUP`. We cap the stream with MAXLEN to
avoid unbounded growth in case workers are down.
"""

from __future__ import annotations

import logging
from typing import Final

from redis.asyncio import Redis

from vizz_api.queue.models import STREAM_RENDER, RenderJob

logger = logging.getLogger("vizz.queue.publisher")

# Hard cap on the number of entries we retain per stream. Approximate
# trimming is fine — speed beats exactness.
_MAX_STREAM_LEN: Final[int] = 10_000


class QueuePublisher:
    """Thin wrapper over `XADD` on the render stream."""

    def __init__(self, redis: Redis, stream: str = STREAM_RENDER) -> None:
        self._redis = redis
        self._stream = stream

    async def publish(self, job: RenderJob) -> str:
        """Push a job and return the Redis-assigned message id."""
        payload = job.model_dump_json()
        msg_id = await self._redis.xadd(
            self._stream,
            {"payload": payload},
            maxlen=_MAX_STREAM_LEN,
            approximate=True,
        )
        logger.info(
            "queue: published job=%s gen=%s engine=%s quality=%s msg=%s",
            job.job_id, job.generation_id, job.engine, job.quality, msg_id,
        )
        return msg_id

    async def stream_length(self) -> int:
        """Useful for tests + dashboards."""
        return int(await self._redis.xlen(self._stream))
