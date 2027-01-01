import { Button, Checkbox } from "@mantine/core";
import { useState } from "react";
import { useUser } from "../../api/user.js";
import { t } from "../../i18n/i18n.js";
import { AddRecipesDialog } from "../../shared/AddRecipesDialog.jsx";
import { Ingredient } from "./Ingredients.jsx";
import classes from "./RecipePage.module.css";

export function AddToShopping({ recipe, scale }) {
  const [opened, setOpened] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpened(true)}>{t("home.recipe.add")}</Button>
      {opened ? <ChooseIngredients recipe={recipe} scale={scale} onClose={() => setOpened(false)} /> : null}
    </>
  );
}

function ChooseIngredients({ recipe, scale, onClose }) {
  const { householdSlug } = useUser();
  const items = recipe.recipeIngredient;
  // Mealie marks the food that a household always has
  const [skipped, setSkipped] = useState(() =>
    new Set(items.filter(({ food }) => food?.householdsWithIngredientFood?.includes(householdSlug))));
  const chosen = items.filter(item => !skipped.has(item));

  const toggle = item => setSkipped((current) => {
    const next = new Set(current);
    if (!next.delete(item)) next.add(item);
    return next;
  });

  return (
    <AddRecipesDialog
      title={t("home.recipe.add")}
      text={t("home.shopping.choose-ingredients")}
      getRecipes={() => (chosen.length > 0 ? [{ recipeId: recipe.id, recipeIncrementQuantity: scale, recipeIngredients: chosen }] : [])}
      onClose={onClose}
    >
      {() => (
        <ul className={classes.ingredients}>
          {items.map(item => (
            <li key={item.referenceId ?? `${item.food?.id} ${item.note}`}>
              <Checkbox
                classNames={{ body: classes.checkBody, labelWrapper: classes.chooseLabel }}
                checked={!skipped.has(item)}
                onChange={() => toggle(item)}
                label={<Ingredient item={item} scale={scale} plain />}
              />
            </li>
          ))}
        </ul>
      )}
    </AddRecipesDialog>
  );
}
