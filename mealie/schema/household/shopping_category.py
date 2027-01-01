from typing import Annotated

from pydantic import UUID4, ConfigDict, Field, StringConstraints

from mealie.schema._mealie import MealieModel
from mealie.schema._mealie.mealie_model import MealieOutModel

ShortText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
HexColor = Annotated[str, StringConstraints(pattern=r"^#[0-9a-fA-F]{6}$")]


class ShoppingCategoryCreate(MealieModel):
    name: ShortText
    color: HexColor = "#959595"
    department: ShortText | None = None
    label_id: UUID4 | None = None


class ShoppingCategoryUpdate(ShoppingCategoryCreate):
    pass


class ShoppingCategoryOut(MealieOutModel):
    id: UUID4
    name: str
    color: str
    position: int
    department: str | None = None
    label_id: UUID4 | None = None
    model_config = ConfigDict(from_attributes=True)


class ShoppingCategoryRuleSet(MealieModel):
    phrase: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]
    category_id: UUID4


class ShoppingCategoryRuleOut(MealieOutModel):
    id: UUID4
    phrase: str
    category_id: UUID4
    model_config = ConfigDict(from_attributes=True)


class ShoppingCategoryGuessOut(MealieOutModel):
    id: UUID4
    phrase: str
    category_id: UUID4 | None = None
    """None: the AI does not know, or the person refused the guess"""
    name: str | None = None
    """The corrected name of the product, when it differs"""
    model_config = ConfigDict(from_attributes=True)


class ShoppingCategoryAsk(MealieModel):
    phrases: Annotated[
        list[Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]],
        Field(min_length=1, max_length=20),
    ]


class ShoppingAiKeySet(MealieModel):
    # Only characters that an HTTP header can have
    api_key: Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^[!-~]{1,300}$")]


class ShoppingCategoriesOut(MealieOutModel):
    """Everything the app needs to sort a list for one person, also without a connection"""

    categories: list[ShoppingCategoryOut] = []
    rules: list[ShoppingCategoryRuleOut] = []
    guesses: list[ShoppingCategoryGuessOut] = []
    has_ai_key: bool = False
    """The key itself never leaves the server"""
