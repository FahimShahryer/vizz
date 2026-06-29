"""Add preview_gif_url + final_gif_url columns.

Revision ID: 0003
Revises: 0002
Create Date: 2026-06-07
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0003"
down_revision: Union[str, Sequence[str], None] = "0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "generations",
        sa.Column("preview_gif_url", sa.String(1024), nullable=True),
    )
    op.add_column(
        "generations",
        sa.Column("final_gif_url", sa.String(1024), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("generations", "final_gif_url")
    op.drop_column("generations", "preview_gif_url")
