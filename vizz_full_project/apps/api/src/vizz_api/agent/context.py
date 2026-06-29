"""AgentContext — typed runtime context injected into every tool.

`ToolRuntime[AgentContext]` is the LangChain 1.x pattern: the LLM
never sees these fields, can't hallucinate them, and tools always
have the IDs + DB factory they need without polluting the prompt.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass

from redis.asyncio import Redis
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker


@dataclass
class AgentContext:
    user_id: uuid.UUID
    project_id: uuid.UUID
    generation_id: uuid.UUID
    db_session_factory: async_sessionmaker[AsyncSession]
    redis: Redis
    # Optional kit selected by the user when creating the generation.
    # The agent reads this and (if set) calls `apply_brand_kit` to
    # paint the IR with the kit's colors.
    brand_kit_id: uuid.UUID | None = None
