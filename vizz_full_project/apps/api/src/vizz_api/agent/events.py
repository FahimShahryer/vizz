"""Pub/sub helper for streaming agent + render events to the FE via SSE.

We use Redis PUBLISH on a per-generation channel. The API's SSE
endpoint subscribes to that channel and re-emits each message as a
`data: <json>\n\n` SSE event. Workers (in other containers) publish
to the same channel, so render progress shows up in the same stream.
"""

from __future__ import annotations

import json
import logging
import uuid
from datetime import datetime, timezone
from typing import Any

from redis.asyncio import Redis

logger = logging.getLogger("vizz.events")


def event_channel(generation_id: uuid.UUID | str) -> str:
    return f"vizz:events:{generation_id}"


async def publish_event(
    redis: Redis,
    generation_id: uuid.UUID | str,
    kind: str,
    data: dict[str, Any] | None = None,
) -> None:
    payload = json.dumps(
        {
            "kind": kind,
            "ts": datetime.now(timezone.utc).isoformat(),
            "data": data or {},
        },
        default=str,
    )
    try:
        await redis.publish(event_channel(generation_id), payload)
    except Exception:  # noqa: BLE001
        # Event publishing must never break the agent / render loop.
        logger.warning("publish_event failed gen=%s kind=%s", generation_id, kind, exc_info=True)
