from typing import Annotated

from pydantic import UUID4, ConfigDict, StringConstraints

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


class ShoppingCategoriesOut(MealieOutModel):
    """Everything the app needs to sort a list for one person, also without a connection"""

    categories: list[ShoppingCategoryOut] = []
    rules: list[ShoppingCategoryRuleOut] = []
