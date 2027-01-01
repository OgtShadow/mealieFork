from functools import cached_property
from typing import Annotated

from fastapi import Body
from pydantic import UUID4

from mealie.repos.repository_shopping_categories import RepositoryShoppingCategories
from mealie.routes._base.base_controllers import BaseUserController
from mealie.routes._base.controller import controller
from mealie.routes._base.permissions import not_found
from mealie.routes._base.routers import UserAPIRouter
from mealie.schema.household.shopping_category import (
    ShoppingCategoriesOut,
    ShoppingCategoryCreate,
    ShoppingCategoryRuleSet,
    ShoppingCategoryUpdate,
)

router = UserAPIRouter(prefix="/households/shopping/categories", tags=["Households: Shopping Categories"])


@controller(router)
class ShoppingCategoriesController(BaseUserController):
    """
    Everybody has their own categories and changes only these, so no permission is needed.
    Each route answers with the whole set, because the app keeps it in one piece.
    """

    @cached_property
    def repo(self) -> RepositoryShoppingCategories:
        return RepositoryShoppingCategories(self.session, self.user.id)

    def _result(self, found: bool = True) -> ShoppingCategoriesOut:
        if not found:
            raise not_found()
        return self.repo.get_all()

    def _require_labels(self, *categories: ShoppingCategoryCreate) -> None:
        for label_id in {category.label_id for category in categories} - {None}:
            if self.repos.group_multi_purpose_labels.get_one(label_id) is None:
                raise not_found()

    @router.get("", response_model=ShoppingCategoriesOut)
    def get_all(self):
        return self._result()

    @router.post("", response_model=ShoppingCategoriesOut, status_code=201)
    def create_many(self, data: Annotated[list[ShoppingCategoryCreate], Body(min_length=1, max_length=100)]):
        """Adds the categories after the ones that are there"""
        self._require_labels(*data)
        self.repo.create_many(data)
        return self._result()

    # The fixed paths must come before the ones with an id

    @router.put("/order", response_model=ShoppingCategoriesOut)
    def update_order(self, category_ids: Annotated[list[UUID4], Body()]):
        return self._result(self.repo.order(category_ids))

    @router.put("/rules", response_model=ShoppingCategoriesOut)
    def set_rule(self, data: ShoppingCategoryRuleSet):
        """Remembers the category of a product, and replaces the one it had before"""
        return self._result(self.repo.set_rule(data.phrase, data.category_id))

    @router.delete("/rules/{rule_id}", response_model=ShoppingCategoriesOut)
    def delete_rule(self, rule_id: UUID4):
        return self._result(self.repo.delete_rule(rule_id))

    @router.post("/copy-from/{user_id}", response_model=ShoppingCategoriesOut)
    def copy_from(self, user_id: UUID4):
        """
        Replaces the whole set with a copy of the set of another person in the same household.
        Answers 404 and changes nothing when that person has no categories.
        """
        person = self.repos.users.get_one(user_id)
        if person is None or person.id == self.user.id or person.household_id != self.household_id:
            raise not_found()
        return self._result(self.repo.replace_with(person.id))

    @router.put("/{category_id}", response_model=ShoppingCategoriesOut)
    def update_one(self, category_id: UUID4, data: ShoppingCategoryUpdate):
        self._require_labels(data)
        return self._result(self.repo.update(category_id, data))

    @router.delete("/{category_id}", response_model=ShoppingCategoriesOut)
    def delete_one(self, category_id: UUID4):
        """Deletes the category with its rules. The items stay on the lists."""
        return self._result(self.repo.delete(category_id))
