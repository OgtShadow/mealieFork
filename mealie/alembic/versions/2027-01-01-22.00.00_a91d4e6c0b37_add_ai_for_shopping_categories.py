"""add the gemini key of each user and what it guessed about products

Revision ID: a91d4e6c0b37
Revises: f3b7c19a52de
Create Date: 2027-01-01 22:00:00.000000

"""

import sqlalchemy as sa
from alembic import op

import mealie.db.migration_types

# revision identifiers, used by Alembic.
revision = "a91d4e6c0b37"
down_revision: str | None = "f3b7c19a52de"
branch_labels: str | tuple[str, ...] | None = None
depends_on: str | tuple[str, ...] | None = None


def upgrade():
    op.create_table(
        "shopping_ai_keys",
        sa.Column("id", mealie.db.migration_types.GUID(), nullable=False),
        sa.Column("user_id", mealie.db.migration_types.GUID(), nullable=False),
        sa.Column("api_key", sa.String(), nullable=False),
        sa.Column("created_at", mealie.db.migration_types.NaiveDateTime(), nullable=True),
        sa.Column("update_at", mealie.db.migration_types.NaiveDateTime(), nullable=True),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", name="shopping_ai_keys_user_id_key"),
    )
    with op.batch_alter_table("shopping_ai_keys", schema=None) as batch_op:
        batch_op.create_index(batch_op.f("ix_shopping_ai_keys_created_at"), ["created_at"], unique=False)

    op.create_table(
        "shopping_category_guesses",
        sa.Column("id", mealie.db.migration_types.GUID(), nullable=False),
        sa.Column("user_id", mealie.db.migration_types.GUID(), nullable=False),
        sa.Column("category_id", mealie.db.migration_types.GUID(), nullable=True),
        sa.Column("phrase", sa.String(), nullable=False),
        sa.Column("normalized_phrase", sa.String(), nullable=False),
        sa.Column("name", sa.String(), nullable=True),
        sa.Column("created_at", mealie.db.migration_types.NaiveDateTime(), nullable=True),
        sa.Column("update_at", mealie.db.migration_types.NaiveDateTime(), nullable=True),
        sa.ForeignKeyConstraint(["category_id"], ["shopping_categories.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "normalized_phrase", name="shopping_category_guesses_user_id_phrase_key"),
    )
    with op.batch_alter_table("shopping_category_guesses", schema=None) as batch_op:
        batch_op.create_index(batch_op.f("ix_shopping_category_guesses_category_id"), ["category_id"], unique=False)
        batch_op.create_index(batch_op.f("ix_shopping_category_guesses_created_at"), ["created_at"], unique=False)
        batch_op.create_index(batch_op.f("ix_shopping_category_guesses_user_id"), ["user_id"], unique=False)


def downgrade():
    op.drop_table("shopping_category_guesses")
    op.drop_table("shopping_ai_keys")
