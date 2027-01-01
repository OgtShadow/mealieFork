import pytest
import sqlalchemy as sa
from alembic.migration import MigrationContext
from alembic.operations import Operations

from mealie.db.models.household.shopping_category import (
    ShoppingAiKey,
    ShoppingCategory,
    ShoppingCategoryGuess,
    ShoppingCategoryRule,
)
from tests.utils.alembic_reader import ALEMBIC_MIGRATIONS, import_file


@pytest.mark.parametrize(
    "revision, models",
    [
        ("f3b7c19a52de", (ShoppingCategory, ShoppingCategoryRule)),
        ("a91d4e6c0b37", (ShoppingCategoryGuess, ShoppingAiKey)),
    ],
)
def test_the_migration_makes_the_tables_of_the_models_and_can_go_back(revision: str, models: tuple):
    path = next(ALEMBIC_MIGRATIONS.glob(f"*{revision}*.py"))
    migration = import_file(f"migration_{revision}", path)
    engine = sa.create_engine("sqlite://")
    try:
        with engine.connect() as connection, Operations.context(MigrationContext.configure(connection)):
            migration.upgrade()
            inspector = sa.inspect(connection)
            for model in models:
                table = model.__table__
                columns = {column["name"]: column["nullable"] for column in inspector.get_columns(table.name)}
                assert columns == {column.name: column.nullable for column in table.columns}
                indexes = {index["name"] for index in inspector.get_indexes(table.name)}
                assert {index.name for index in table.indexes} <= indexes

            migration.downgrade()
            assert sa.inspect(connection).get_table_names() == []
    finally:
        engine.dispose()
