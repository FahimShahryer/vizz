"""Add scene_ir_history column for undo support.

Revision ID: 0002
Revises: 0001
Create Date: 2026-06-07

"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0002"
down_revision: Union[str, Sequence[str], None] = "0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # JSONB array of previous Scene IRs. Newest goes at the end;
    # undo pops from the end and restores it as the current IR.
    op.add_column(
        "generations",
        sa.Column(
            "scene_ir_history",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'[]'::jsonb"),
        ),
    )


def downgrade() -> None:
    op.drop_column("generations", "scene_ir_history")
