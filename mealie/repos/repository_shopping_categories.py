from collections.abc import Sequence

from pydantic import UUID4
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from mealie.db.models.household.shopping_category import ShoppingCategory, ShoppingCategoryRule
from mealie.schema.household.shopping_category import (
    ShoppingCategoriesOut,
    ShoppingCategoryCreate,
    ShoppingCategoryUpdate,
)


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

    def _delete(self, row: ShoppingCategory | ShoppingCategoryRule | None) -> bool:
        if row is None:
            return False

        self.session.delete(row)
        self.session.commit()
        return True

    def get_all(self) -> ShoppingCategoriesOut:
        return ShoppingCategoriesOut.model_validate({"categories": self._categories(), "rules": self._rules()})

    def create_many(self, data: list[ShoppingCategoryCreate]) -> None:
        last = self.session.scalar(
            select(func.max(ShoppingCategory.position)).where(ShoppingCategory.user_id == self.user_id)
        )
        start = 0 if last is None else last + 1
        self.session.add_all(
            ShoppingCategory(user_id=self.user_id, position=start + i, **category.model_dump())
            for i, category in enumerate(data)
        )
        self.session.commit()

    def update(self, category_id: UUID4, data: ShoppingCategoryUpdate) -> bool:
        category = self._category(category_id)
        if category is None:
            return False

        for key, value in data.model_dump().items():
            setattr(category, key, value)
        self.session.commit()
        return True

    def delete(self, category_id: UUID4) -> bool:
        """Also deletes the rules of the category"""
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
        # The old rules must go first, because a phrase can be there only once
        self.session.flush()
        self.session.add_all(copies)
        self.session.commit()
        return True
