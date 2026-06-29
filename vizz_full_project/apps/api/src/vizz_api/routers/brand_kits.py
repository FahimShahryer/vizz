"""Brand kit CRUD endpoints.

All kits belong to the seeded dev user until auth lands; the model
already has `user_id` so this becomes user-scoped without a schema
change.
"""

from __future__ import annotations

import logging
import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from vizz_api.db import get_db_session
from vizz_api.models import BrandKit
from vizz_api.models.user import DEV_USER_ID
from vizz_api.schemas.brand_kits import (
    BrandColors,
    BrandFonts,
    BrandKitCreate,
    BrandKitOut,
    BrandKitUpdate,
)

logger = logging.getLogger("vizz.routers.brand_kits")

router = APIRouter(prefix="/brand-kits", tags=["brand-kits"])


def _to_out(kit: BrandKit) -> BrandKitOut:
    return BrandKitOut(
        id=kit.id,
        user_id=kit.user_id,
        name=kit.name,
        colors=BrandColors.model_validate(kit.colors or {}),
        fonts=BrandFonts.model_validate(kit.fonts or {}),
        logo_url=kit.logo_url,
        created_at=kit.created_at,
        updated_at=kit.updated_at,
    )


@router.get("", response_model=list[BrandKitOut])
async def list_brand_kits(
    db: Annotated[AsyncSession, Depends(get_db_session)],
) -> list[BrandKitOut]:
    stmt = (
        select(BrandKit)
        .where(BrandKit.user_id == DEV_USER_ID)
        .order_by(BrandKit.created_at.desc())
    )
    rows = (await db.execute(stmt)).scalars().all()
    return [_to_out(r) for r in rows]


@router.post("", response_model=BrandKitOut, status_code=status.HTTP_201_CREATED)
async def create_brand_kit(
    body: BrandKitCreate,
    db: Annotated[AsyncSession, Depends(get_db_session)],
) -> BrandKitOut:
    kit = BrandKit(
        user_id=DEV_USER_ID,
        name=body.name,
        colors=body.colors.model_dump(),
        fonts=body.fonts.model_dump(),
        logo_url=body.logo_url,
    )
    db.add(kit)
    await db.commit()
    await db.refresh(kit)
    logger.info("brand_kit: created id=%s name=%r", kit.id, kit.name)
    return _to_out(kit)


@router.get("/{kit_id}", response_model=BrandKitOut)
async def get_brand_kit(
    kit_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db_session)],
) -> BrandKitOut:
    kit = await db.get(BrandKit, kit_id)
    if kit is None or kit.user_id != DEV_USER_ID:
        raise HTTPException(404, f"Brand kit {kit_id} not found")
    return _to_out(kit)


@router.patch("/{kit_id}", response_model=BrandKitOut)
async def patch_brand_kit(
    kit_id: uuid.UUID,
    body: BrandKitUpdate,
    db: Annotated[AsyncSession, Depends(get_db_session)],
) -> BrandKitOut:
    kit = await db.get(BrandKit, kit_id)
    if kit is None or kit.user_id != DEV_USER_ID:
        raise HTTPException(404, f"Brand kit {kit_id} not found")
    if body.name is not None:
        kit.name = body.name
    if body.colors is not None:
        kit.colors = body.colors.model_dump()
    if body.fonts is not None:
        kit.fonts = body.fonts.model_dump()
    if body.logo_url is not None:
        kit.logo_url = body.logo_url
    await db.commit()
    await db.refresh(kit)
    return _to_out(kit)


@router.delete("/{kit_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_brand_kit(
    kit_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db_session)],
) -> None:
    kit = await db.get(BrandKit, kit_id)
    if kit is None or kit.user_id != DEV_USER_ID:
        raise HTTPException(404, f"Brand kit {kit_id} not found")
    await db.delete(kit)
    await db.commit()
