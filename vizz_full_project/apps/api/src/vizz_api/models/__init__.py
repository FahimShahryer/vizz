"""SQLAlchemy ORM models.

Importing each model here ensures it's registered on Base.metadata
so Alembic autogenerate (and Base.metadata.create_all in tests) sees
every table.
"""

from vizz_api.models.asset import Asset
from vizz_api.models.base import Base
from vizz_api.models.brand_kit import BrandKit
from vizz_api.models.conversation import Conversation
from vizz_api.models.generation import Generation, GenerationStatus, RenderEngine
from vizz_api.models.generation_event import GenerationEvent
from vizz_api.models.project import Project
from vizz_api.models.user import User

__all__ = [
    "Base",
    "User",
    "Project",
    "BrandKit",
    "Generation",
    "GenerationStatus",
    "RenderEngine",
    "GenerationEvent",
    "Conversation",
    "Asset",
]
