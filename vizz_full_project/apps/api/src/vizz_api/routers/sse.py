"""SSE endpoint that pipes a generation's event channel to the client.

GET /generations/{id}/stream

Subscribes to `vizz:events:<id>` on Redis pub/sub. Workers and agent
tools publish JSON events there; we re-emit each as a `data:` SSE
event. Terminates when we see `render_done` or `render_failed`.
"""

from __future__ import annotations

import asyncio
import json
import logging
import uuid
from collections.abc import AsyncIterator
from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from redis.asyncio import Redis

from vizz_api.agent.events import event_channel
from vizz_api.redis_client import get_redis

logger = logging.getLogger("vizz.sse")

router = APIRouter(prefix="/generations", tags=["sse"])

_TERMINAL_KINDS = {"render_done", "render_failed"}
# After the agent finishes we also want the FE to be able to close
# the stream itself. We auto-stop after this much idle time so
# orphan connections don't leak.
_IDLE_TIMEOUT_SEC = 120


async def _event_stream(redis: Redis, generation_id: uuid.UUID) -> AsyncIterator[bytes]:
    pubsub = redis.pubsub()
    channel = event_channel(generation_id)
    await pubsub.subscribe(channel)
    logger.info("sse: subscribed gen=%s channel=%s", generation_id, channel)
    # Open the stream with a hello event so the FE knows the
    # connection is live (and so any intermediate proxy flushes).
    yield (
        f"event: hello\ndata: "
        f'{{"generation_id": "{generation_id}"}}\n\n'
    ).encode()

    try:
        while True:
            try:
                msg = await asyncio.wait_for(
                    pubsub.get_message(ignore_subscribe_messages=True, timeout=15),
                    timeout=_IDLE_TIMEOUT_SEC,
                )
            except asyncio.TimeoutError:
                # No events for the idle period — send a keep-alive comment
                # and stop. The FE can re-connect if needed.
                yield b": idle-timeout\n\n"
                return
            if msg is None:
                # 15s of no messages — send a comment to keep proxies happy.
                yield b": keepalive\n\n"
                continue
            raw = msg.get("data")
            if not isinstance(raw, (str, bytes)):
                continue
            text = raw if isinstance(raw, str) else raw.decode()
            yield f"data: {text}\n\n".encode()
            try:
                payload = json.loads(text)
                if payload.get("kind") in _TERMINAL_KINDS:
                    return
            except json.JSONDecodeError:
                continue
    finally:
        try:
            await pubsub.unsubscribe(channel)
        finally:
            await pubsub.aclose()


@router.get("/{generation_id}/stream")
async def stream_generation_events(
    generation_id: uuid.UUID,
    redis: Annotated[Redis, Depends(get_redis)],
) -> StreamingResponse:
    return StreamingResponse(
        _event_stream(redis, generation_id),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",  # tell nginx/Caddy not to buffer
        },
    )
