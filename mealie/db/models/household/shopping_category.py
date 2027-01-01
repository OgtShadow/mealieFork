from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Integer, String, UniqueConstraint, orm
from sqlalchemy.orm import Mapped, mapped_column

from .._model_base import SqlAlchemyBase
from .._model_utils.guid import GUID

if TYPE_CHECKING:
    from ..recipe.labels import MultiPurposeLabel
    from ..users import User


class ShoppingCategory(SqlAlchemyBase):
    """
    A category in one person's own view of the shopping lists. The items do not know about it: the app
    finds the category of each item from the rules, so two people can see one list in different ways.
    """

    __tablename__ = "shopping_categories"

    id: Mapped[GUID] = mapped_column(GUID, primary_key=True, default=GUID.generate)

    # The other sides of these relationships are backrefs, so the models from upstream stay as they are
    user_id: Mapped[GUID] = mapped_column(GUID, ForeignKey("users.id"), nullable=False, index=True)
    user: Mapped[User] = orm.relationship(
        "User", backref=orm.backref("shopping_categories", cascade="all, delete-orphan")
    )
    label_id: Mapped[GUID | None] = mapped_column(GUID, ForeignKey("multi_purpose_labels.id"), index=True)
    label: Mapped[MultiPurposeLabel | None] = orm.relationship(
        "MultiPurposeLabel", backref=orm.backref("shopping_categories")
    )

    name: Mapped[str] = mapped_column(String, nullable=False)
    color: Mapped[str] = mapped_column(String, nullable=False)
    position: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    department: Mapped[str | None] = mapped_column(String)
    """The part of the app's dictionary that fills this category, e.g. "dairy". The app owns the list of names."""

    rules: Mapped[list[ShoppingCategoryRule]] = orm.relationship(
        "ShoppingCategoryRule", back_populates="category", cascade="all, delete-orphan"
    )
    guesses: Mapped[list[ShoppingCategoryGuess]] = orm.relationship(
        "ShoppingCategoryGuess", back_populates="category", cascade="all, delete-orphan"
    )


class ShoppingCategoryRule(SqlAlchemyBase):
    """A correction that one person made: this product belongs to that category."""

    __tablename__ = "shopping_category_rules"
    __table_args__ = (
        UniqueConstraint("user_id", "normalized_phrase", name="shopping_category_rules_user_id_phrase_key"),
    )

    id: Mapped[GUID] = mapped_column(GUID, primary_key=True, default=GUID.generate)

    user_id: Mapped[GUID] = mapped_column(GUID, ForeignKey("users.id"), nullable=False, index=True)
    category_id: Mapped[GUID] = mapped_column(GUID, ForeignKey("shopping_categories.id"), nullable=False, index=True)
    category: Mapped[ShoppingCategory] = orm.relationship("ShoppingCategory", back_populates="rules")

    phrase: Mapped[str] = mapped_column(String, nullable=False)
    normalized_phrase: Mapped[str] = mapped_column(String, nullable=False)
    """Without accents, so "mąka" and "maka" share one rule."""


class ShoppingCategoryGuess(SqlAlchemyBase):
    """
    What the AI said about a product that the app does not know. It is no rule until the person accepts it.
    Without a category the AI does not know either, or the person refused the guess, so nobody asks again.
    """

    __tablename__ = "shopping_category_guesses"
    __table_args__ = (
        UniqueConstraint("user_id", "normalized_phrase", name="shopping_category_guesses_user_id_phrase_key"),
    )

    id: Mapped[GUID] = mapped_column(GUID, primary_key=True, default=GUID.generate)

    user_id: Mapped[GUID] = mapped_column(GUID, ForeignKey("users.id"), nullable=False, index=True)
    user: Mapped[User] = orm.relationship(
        "User", backref=orm.backref("shopping_category_guesses", cascade="all, delete-orphan")
    )
    category_id: Mapped[GUID | None] = mapped_column(GUID, ForeignKey("shopping_categories.id"), index=True)
    category: Mapped[ShoppingCategory | None] = orm.relationship("ShoppingCategory", back_populates="guesses")

    phrase: Mapped[str] = mapped_column(String, nullable=False)
    normalized_phrase: Mapped[str] = mapped_column(String, nullable=False)
    name: Mapped[str | None] = mapped_column(String)
    """The name without typos and in its basic form, when it differs from the phrase"""


class ShoppingAiKey(SqlAlchemyBase):
    """
    The Gemini key of one person. It has its own table, so that no route that gives the data of a user can give the key.
    """

    __tablename__ = "shopping_ai_keys"
    __table_args__ = (UniqueConstraint("user_id", name="shopping_ai_keys_user_id_key"),)

    id: Mapped[GUID] = mapped_column(GUID, primary_key=True, default=GUID.generate)

    user_id: Mapped[GUID] = mapped_column(GUID, ForeignKey("users.id"), nullable=False)
    user: Mapped[User] = orm.relationship("User", backref=orm.backref("shopping_ai_keys", cascade="all, delete-orphan"))
    api_key: Mapped[str] = mapped_column(String, nullable=False)
