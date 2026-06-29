"""Seed the database with the fixed dev user.

Idempotent: re-running this is safe. Auth comes later; every API
call uses DEV_USER_ID until then.

Run inside the api container:
    docker compose exec api python -m vizz_api.scripts.seed
"""

from __future__ import annotations

import asyncio
import logging

from sqlalchemy.dialects.postgresql import insert as pg_insert

from vizz_api.config import settings
from vizz_api.db import make_engine, make_session_factory
from vizz_api.models import User
from vizz_api.models.user import DEV_USER_ID

logger = logging.getLogger("vizz.seed")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


async def main() -> None:
    engine = make_engine(settings.database_url)
    session_factory = make_session_factory(engine)

    try:
        async with session_factory() as session, session.begin():
            stmt = (
                pg_insert(User)
                .values(
                    id=DEV_USER_ID,
                    email="dev@vizz.local",
                    display_name="Dev User",
                )
                .on_conflict_do_nothing(index_elements=[User.id])
            )
            await session.execute(stmt)

        logger.info("seed: dev user ensured (id=%s)", DEV_USER_ID)
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
