"""Reusable Redis-Streams consumer loop.

Reads from a stream as part of a consumer group, hands each message
to a handler, then XACKs on success. Failures stay PENDING so they
can be re-claimed by another consumer via XCLAIM (we'll add a
janitor task in step 10).
"""

from __future__ import annotations

import asyncio
import logging
from collections.abc import Awaitable, Callable

from redis.asyncio import Redis
from redis.exceptions import ConnectionError as RedisConnectionError
from redis.exceptions import ResponseError
from redis.exceptions import TimeoutError as RedisTimeoutError

from worker_manim.queue_models import RenderJob

logger = logging.getLogger("vizz.worker.consumer")

Handler = Callable[[RenderJob], Awaitable[None]]


class StreamConsumer:
    def __init__(
        self,
        redis: Redis,
        stream: str,
        group: str,
        consumer_name: str,
        *,
        block_ms: int = 5000,
        batch: int = 1,
    ) -> None:
        self._redis = redis
        self._stream = stream
        self._group = group
        self._consumer = consumer_name
        self._block_ms = block_ms
        self._batch = batch

    async def ensure_group(self) -> None:
        """Idempotently create the consumer group + the stream itself.

        Created with id='$' so a freshly-added worker doesn't replay
        historical jobs that earlier workers already processed.
        """
        try:
            await self._redis.xgroup_create(
                name=self._stream,
                groupname=self._group,
                id="$",
                mkstream=True,
            )
            logger.info(
                "queue: created group=%s on stream=%s", self._group, self._stream
            )
        except ResponseError as e:
            if "BUSYGROUP" in str(e):
                logger.info(
                    "queue: group=%s already exists on stream=%s",
                    self._group, self._stream,
                )
            else:
                raise

    async def run(self, handler: Handler) -> None:
        """Block forever, dispatching messages to `handler`."""
        await self.ensure_group()
        logger.info(
            "consumer: starting loop name=%s group=%s stream=%s",
            self._consumer, self._group, self._stream,
        )
        while True:
            try:
                messages = await self._redis.xreadgroup(
                    groupname=self._group,
                    consumername=self._consumer,
                    streams={self._stream: ">"},
                    count=self._batch,
                    block=self._block_ms,
                )
            except (RedisTimeoutError, RedisConnectionError) as exc:
                # Expected: client-side socket timeout (block window elapsed)
                # or a transient blip. Don't spam tracebacks.
                logger.debug("consumer: xread transient: %s — retrying", exc)
                await asyncio.sleep(0.5)
                continue
            except Exception:  # noqa: BLE001
                logger.exception("consumer: xreadgroup failed, retrying in 1s")
                await asyncio.sleep(1)
                continue

            if not messages:
                continue  # block period elapsed with no messages

            for _stream_name, items in messages:
                for msg_id, fields in items:
                    payload = fields.get("payload")
                    if payload is None:
                        logger.warning("consumer: msg=%s has no payload field, skipping", msg_id)
                        await self._redis.xack(self._stream, self._group, msg_id)
                        continue
                    try:
                        job = RenderJob.model_validate_json(payload)
                    except Exception:  # noqa: BLE001
                        logger.exception("consumer: invalid job envelope msg=%s", msg_id)
                        # Bad envelope — ack to drop it. Real handler would DLQ.
                        await self._redis.xack(self._stream, self._group, msg_id)
                        continue

                    try:
                        await handler(job)
                        await self._redis.xack(self._stream, self._group, msg_id)
                        logger.info(
                            "consumer: handled+ack msg=%s job=%s",
                            msg_id, job.job_id,
                        )
                    except Exception:  # noqa: BLE001
                        # Don't ack — leaves the message PENDING for retry.
                        logger.exception(
                            "consumer: handler failed for msg=%s job=%s",
                            msg_id, job.job_id,
                        )
