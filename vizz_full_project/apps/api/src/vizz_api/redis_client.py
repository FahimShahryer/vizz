"""Async Redis client wiring.

We create one connection pool at startup, store it on app.state, and
expose a dependency for handlers. The same client will be used by the
queue publisher in Step 5 and the SSE pub/sub channel in Step 8.
"""

from __future__ import annotations

from fastapi import Request
from redis.asyncio import Redis, from_url


def make_redis(redis_url: str) -> Redis:
    """Create an async Redis client with response decoding on."""
    return from_url(
        redis_url,
        encoding="utf-8",
        decode_responses=True,
        socket_keepalive=True,
        health_check_interval=30,
    )


async def get_redis(request: Request) -> Redis:
    """FastAPI dependency returning the shared Redis client."""
    client: Redis = request.app.state.redis
    return client
