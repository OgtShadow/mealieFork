"""add shopping categories of each user

This migration belongs to the fork, not to upstream Mealie. When a merge from upstream brings a migration that also
revises 6ae37584f7d4, Alembic finds two heads. Add a merge revision then (`alembic merge heads`). Do not change
`down_revision` here: databases that already have this revision would skip the migration from upstream.

Revision ID: f3b7c19a52de
Revises: 6ae37584f7d4
Create Date: 2027-01-01 16:00:00.000000

"""

import sqlalchemy as sa
from alembic import op

import mealie.db.migration_types

# revision identifiers, used by Alembic.
revision = "f3b7c19a52de"
down_revision: str | None = "6ae37584f7d4"
branch_labels: str | tuple[str, ...] | None = None
depends_on: str | tuple[str, ...] | None = None


def upgrade():
    op.create_table(
        "shopping_categories",
        sa.Column("id", mealie.db.migration_types.GUID(), nullable=False),
        sa.Column("user_id", mealie.db.migration_types.GUID(), nullable=False),
        sa.Column("label_id", mealie.db.migration_types.GUID(), nullable=True),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("color", sa.String(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("department", sa.String(), nullable=True),
        sa.Column("created_at", mealie.db.migration_types.NaiveDateTime(), nullable=True),
        sa.Column("update_at", mealie.db.migration_types.NaiveDateTime(), nullable=True),
        sa.ForeignKeyConstraint(["label_id"], ["multi_purpose_labels.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    with op.batch_alter_table("shopping_categories", schema=None) as batch_op:
        batch_op.create_index(batch_op.f("ix_shopping_categories_created_at"), ["created_at"], unique=False)
        batch_op.create_index(batch_op.f("ix_shopping_categories_label_id"), ["label_id"], unique=False)
        batch_op.create_index(batch_op.f("ix_shopping_categories_user_id"), ["user_id"], unique=False)

    op.create_table(
        "shopping_category_rules",
        sa.Column("id", mealie.db.migration_types.GUID(), nullable=False),
        sa.Column("user_id", mealie.db.migration_types.GUID(), nullable=False),
        sa.Column("category_id", mealie.db.migration_types.GUID(), nullable=False),
        sa.Column("phrase", sa.String(), nullable=False),
        sa.Column("normalized_phrase", sa.String(), nullable=False),
        sa.Column("created_at", mealie.db.migration_types.NaiveDateTime(), nullable=True),
        sa.Column("update_at", mealie.db.migration_types.NaiveDateTime(), nullable=True),
        sa.ForeignKeyConstraint(["category_id"], ["shopping_categories.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "normalized_phrase", name="shopping_category_rules_user_id_phrase_key"),
    )
    with op.batch_alter_table("shopping_category_rules", schema=None) as batch_op:
        batch_op.create_index(batch_op.f("ix_shopping_category_rules_category_id"), ["category_id"], unique=False)
        batch_op.create_index(batch_op.f("ix_shopping_category_rules_created_at"), ["created_at"], unique=False)
        batch_op.create_index(batch_op.f("ix_shopping_category_rules_user_id"), ["user_id"], unique=False)


def downgrade():
    op.drop_table("shopping_category_rules")
    op.drop_table("shopping_categories")
