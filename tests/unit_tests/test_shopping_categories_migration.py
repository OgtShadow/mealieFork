import sqlalchemy as sa
from alembic.migration import MigrationContext
from alembic.operations import Operations

from mealie.db.models.household.shopping_category import ShoppingCategory, ShoppingCategoryRule
from tests.utils.alembic_reader import ALEMBIC_MIGRATIONS, import_file


def test_the_migration_makes_the_tables_of_the_models_and_can_go_back():
    path = next(ALEMBIC_MIGRATIONS.glob("*f3b7c19a52de*.py"))
    migration = import_file("add_shopping_categories", path)
    engine = sa.create_engine("sqlite://")
    try:
        with engine.connect() as connection, Operations.context(MigrationContext.configure(connection)):
            migration.upgrade()
            inspector = sa.inspect(connection)
            for model in (ShoppingCategory, ShoppingCategoryRule):
                table = model.__table__
                columns = {column["name"]: column["nullable"] for column in inspector.get_columns(table.name)}
                assert columns == {column.name: column.nullable for column in table.columns}
                indexes = {index["name"] for index in inspector.get_indexes(table.name)}
                assert {index.name for index in table.indexes} <= indexes

            migration.downgrade()
            assert sa.inspect(connection).get_table_names() == []
    finally:
        engine.dispose()
