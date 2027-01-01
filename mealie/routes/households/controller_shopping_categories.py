from functools import cached_property
from typing import Annotated

from fastapi import Body, HTTPException, status
from pydantic import UUID4

from mealie.repos.repository_shopping_categories import RepositoryShoppingCategories
from mealie.routes._base.base_controllers import BaseUserController
from mealie.routes._base.controller import controller
from mealie.routes._base.permissions import not_found
from mealie.routes._base.routers import UserAPIRouter
from mealie.schema.household.shopping_category import (
    ShoppingAiKeySet,
    ShoppingCategoriesOut,
    ShoppingCategoryAsk,
    ShoppingCategoryCreate,
    ShoppingCategoryRuleSet,
    ShoppingCategoryUpdate,
)
from mealie.services.household_services import shopping_category_ai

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

    def _ai_failure(self, error: shopping_category_ai.GeminiError) -> HTTPException:
        # The message comes from Gemini or from us, and never has the key
        self.logger.warning(f"Gemini: {error}")
        refused = isinstance(error, shopping_category_ai.GeminiKeyError)
        return HTTPException(status.HTTP_400_BAD_REQUEST if refused else status.HTTP_502_BAD_GATEWAY)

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

    @router.put("/ai-key", response_model=ShoppingCategoriesOut)
    def set_ai_key(self, data: ShoppingAiKeySet):
        """Saves the Gemini key of this person. Answers 400 when Gemini refuses it, 502 when Gemini does not answer."""
        try:
            shopping_category_ai.check_key(data.api_key)
        except shopping_category_ai.GeminiError as e:
            raise self._ai_failure(e) from e
        self.repo.set_ai_key(data.api_key)
        return self._result()

    @router.delete("/ai-key", response_model=ShoppingCategoriesOut)
    def delete_ai_key(self):
        """The guesses stay, because they work without the key"""
        return self._result(self.repo.delete_ai_key())

    @router.post("/guesses", response_model=ShoppingCategoriesOut)
    def guess(self, data: ShoppingCategoryAsk):
        """
        Asks Gemini about the products that have no answer yet. Answers 409 without a key or without categories,
        400 when Gemini refuses the key, and 502 when Gemini does not answer.
        """
        api_key = self.repo.get_ai_key()
        categories = [
            shopping_category_ai.CategoryChoice(category.name, category.department)
            for category in self.repo.get_all().categories
        ]
        if not api_key or not categories:
            raise HTTPException(status.HTTP_409_CONFLICT)
        if phrases := self.repo.without_answer(data.phrases):
            # Ends the transaction, so the database does not wait for Gemini
            self.session.commit()
            try:
                guesses = shopping_category_ai.choose_categories(api_key, phrases, categories)
            except shopping_category_ai.GeminiError as e:
                raise self._ai_failure(e) from e
            self.repo.save_guesses(dict(zip(phrases, guesses, strict=True)))
        return self._result()

    @router.delete("/guesses/{guess_id}", response_model=ShoppingCategoriesOut)
    def refuse_guess(self, guess_id: UUID4):
        """Takes the category away from the product, and remembers not to ask about it again"""
        return self._result(self.repo.refuse_guess(guess_id))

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
