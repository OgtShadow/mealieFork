from collections.abc import Sequence
from typing import TYPE_CHECKING

from pydantic import UUID4
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from mealie.db.models.household.shopping_category import (
    ShoppingAiKey,
    ShoppingCategory,
    ShoppingCategoryGuess,
    ShoppingCategoryRule,
)
from mealie.schema.household.shopping_category import (
    ShoppingCategoriesOut,
    ShoppingCategoryCreate,
    ShoppingCategoryUpdate,
)

if TYPE_CHECKING:
    from mealie.services.household_services.shopping_category_ai import Guess


class RepositoryShoppingCategories:
    """
    The shopping categories of one person. Every query has the user in it, so what belongs to another
    person looks the same as what does not exist: the methods return `False` for both.
    """

    def __init__(self, session: Session, user_id: UUID4) -> None:
        self.session = session
        self.user_id = user_id

    def _categories(self) -> Sequence[ShoppingCategory]:
        stmt = (
            select(ShoppingCategory)
            .where(ShoppingCategory.user_id == self.user_id)
            .order_by(ShoppingCategory.position, ShoppingCategory.created_at)
        )
        return self.session.execute(stmt).scalars().all()

    def _rules(self) -> Sequence[ShoppingCategoryRule]:
        stmt = (
            select(ShoppingCategoryRule)
            .where(ShoppingCategoryRule.user_id == self.user_id)
            .order_by(ShoppingCategoryRule.phrase)
        )
        return self.session.execute(stmt).scalars().all()

    def _category(self, category_id: UUID4) -> ShoppingCategory | None:
        stmt = select(ShoppingCategory).where(
            ShoppingCategory.id == category_id, ShoppingCategory.user_id == self.user_id
        )
        return self.session.execute(stmt).scalars().one_or_none()

    def _guesses(self) -> Sequence[ShoppingCategoryGuess]:
        stmt = (
            select(ShoppingCategoryGuess)
            .where(ShoppingCategoryGuess.user_id == self.user_id)
            .order_by(ShoppingCategoryGuess.phrase)
        )
        return self.session.execute(stmt).scalars().all()

    def _forget_unknown(self) -> None:
        """A new or changed category can fit the products that had none"""
        self.session.execute(
            delete(ShoppingCategoryGuess).where(
                ShoppingCategoryGuess.user_id == self.user_id, ShoppingCategoryGuess.category_id.is_(None)
            )
        )

    def _delete(self, row: ShoppingCategory | ShoppingCategoryRule | ShoppingAiKey | None) -> bool:
        if row is None:
            return False

        self.session.delete(row)
        self.session.commit()
        return True

    def get_all(self) -> ShoppingCategoriesOut:
        return ShoppingCategoriesOut.model_validate(
            {
                "categories": self._categories(),
                "rules": self._rules(),
                "guesses": self._guesses(),
                "has_ai_key": self._key_row() is not None,
            }
        )

    def create_many(self, data: list[ShoppingCategoryCreate]) -> None:
        last = self.session.scalar(
            select(func.max(ShoppingCategory.position)).where(ShoppingCategory.user_id == self.user_id)
        )
        start = 0 if last is None else last + 1
        self.session.add_all(
            ShoppingCategory(user_id=self.user_id, position=start + i, **category.model_dump())
            for i, category in enumerate(data)
        )
        self._forget_unknown()
        self.session.commit()

    def update(self, category_id: UUID4, data: ShoppingCategoryUpdate) -> bool:
        category = self._category(category_id)
        if category is None:
            return False

        for key, value in data.model_dump().items():
            setattr(category, key, value)
        self._forget_unknown()
        self.session.commit()
        return True

    def delete(self, category_id: UUID4) -> bool:
        """Also deletes the rules and the guesses of the category"""
        return self._delete(self._category(category_id))

    def order(self, category_ids: list[UUID4]) -> bool:
        """Categories that are not in the list go last and keep their order"""
        categories = self._categories()
        if not set(category_ids) <= {category.id for category in categories}:
            return False

        places = {category_id: i for i, category_id in enumerate(category_ids)}
        for i, category in enumerate(sorted(categories, key=lambda c: places.get(c.id, len(places)))):  # type: ignore
            category.position = i
        self.session.commit()
        return True

    def set_rule(self, phrase: str, category_id: UUID4) -> bool:
        """Each phrase has one category, so a new correction replaces the old one"""
        if self._category(category_id) is None:
            return False

        phrase = " ".join(phrase.lower().split())
        try:
            self._save_rule(phrase, category_id)
        except IntegrityError:
            # Another device of this person has just saved the same phrase
            self.session.rollback()
            self._save_rule(phrase, category_id)
        return True

    def _save_rule(self, phrase: str, category_id: UUID4) -> None:
        normalized = ShoppingCategoryRule.normalize(phrase)
        stmt = select(ShoppingCategoryRule).where(
            ShoppingCategoryRule.user_id == self.user_id, ShoppingCategoryRule.normalized_phrase == normalized
        )
        rule = self.session.execute(stmt).scalars().one_or_none()
        if rule is None:
            rule = ShoppingCategoryRule(user_id=self.user_id, normalized_phrase=normalized)
            self.session.add(rule)
        rule.phrase = phrase
        rule.category_id = category_id  # type: ignore
        self.session.commit()

    def delete_rule(self, rule_id: UUID4) -> bool:
        stmt = select(ShoppingCategoryRule).where(
            ShoppingCategoryRule.id == rule_id, ShoppingCategoryRule.user_id == self.user_id
        )
        return self._delete(self.session.execute(stmt).scalars().one_or_none())

    def replace_with(self, source_user_id: UUID4) -> bool:
        """Replaces the whole set with a copy of another person's set. Changes nothing when that one is empty."""
        source = RepositoryShoppingCategories(self.session, source_user_id)._categories()
        if not source:
            return False

        copies = [
            ShoppingCategory(
                user_id=self.user_id,
                name=category.name,
                color=category.color,
                position=i,
                department=category.department,
                label_id=category.label_id,
                rules=[
                    ShoppingCategoryRule(
                        user_id=self.user_id, phrase=rule.phrase, normalized_phrase=rule.normalized_phrase
                    )
                    for rule in category.rules
                ],
            )
            for i, category in enumerate(source)
        ]
        for category in self._categories():
            self.session.delete(category)
        self._forget_unknown()
        # The old rules must go first, because a phrase can be there only once
        self.session.flush()
        self.session.add_all(copies)
        self.session.commit()
        return True

    # ================================================================
    # AI

    def _key_row(self) -> ShoppingAiKey | None:
        stmt = select(ShoppingAiKey).where(ShoppingAiKey.user_id == self.user_id)
        return self.session.execute(stmt).scalars().one_or_none()

    def get_ai_key(self) -> str | None:
        row = self._key_row()
        return row.api_key if row else None

    def set_ai_key(self, api_key: str) -> None:
        row = self._key_row()
        if row is None:
            row = ShoppingAiKey(user_id=self.user_id)
            self.session.add(row)
        row.api_key = api_key
        self.session.commit()

    def delete_ai_key(self) -> bool:
        return self._delete(self._key_row())

    def without_answer(self, phrases: list[str]) -> list[str]:
        """The phrases that have no rule and no guess yet, each of them once"""
        phrases = [" ".join(phrase.lower().split()) for phrase in phrases]
        known = {row.normalized_phrase for row in [*self._rules(), *self._guesses()]}
        return list({n: p for p in phrases if (n := ShoppingCategoryRule.normalize(p)) and n not in known}.values())

    def save_guesses(self, guesses: dict[str, Guess]) -> None:
        """Takes the guess of each phrase. Keeps what another device of this person has saved in the meantime."""
        # The categories can have changed while the AI was thinking
        ids = {category.name: category.id for category in reversed(self._categories())}
        for phrase in self.without_answer(list(guesses)):
            guess = guesses[phrase]
            self.session.add(
                ShoppingCategoryGuess(
                    user_id=self.user_id,
                    phrase=phrase,
                    normalized_phrase=ShoppingCategoryGuess.normalize(phrase),
                    category_id=ids.get(guess.category) if guess.category else None,
                    name=guess.name,
                )
            )
        try:
            self.session.commit()
        except IntegrityError:
            # The other device was faster by a moment, and its answer is as good as this one
            self.session.rollback()

    def refuse_guess(self, guess_id: UUID4) -> bool:
        """The product goes back to the ones without a category, and nobody asks about it again"""
        stmt = select(ShoppingCategoryGuess).where(
            ShoppingCategoryGuess.id == guess_id, ShoppingCategoryGuess.user_id == self.user_id
        )
        guess = self.session.execute(stmt).scalars().one_or_none()
        if guess is None:
            return False
        guess.category_id = None
        self.session.commit()
        return True
