import { Button, Checkbox, Stack } from "@mantine/core";
import { useState } from "react";
import { t } from "../../i18n/i18n.js";
import { AddRecipesDialog } from "../../shared/AddRecipesDialog.jsx";

/** Puts the ingredients of all planned recipes on a shopping list. */
export function AddWeek({ entries }) {
  const [opened, setOpened] = useState(false);
  const planned = [...Map.groupBy(entries.filter(entry => entry.recipe), entry => entry.recipe.id).values()]
    .map(group => ({ recipe: group[0].recipe, times: group.length }));
  if (planned.length === 0) return null;
  return (
    <>
      <Button variant="outline" onClick={() => setOpened(true)}>{t("home.plan.add-week")}</Button>
      {opened ? <ChooseRecipes planned={planned} onClose={() => setOpened(false)} /> : null}
    </>
  );
}

function ChooseRecipes({ planned, onClose }) {
  const [choices, setChoices] = useState({});
  const isOnList = (list, recipe) => !!list?.recipeReferences.some(({ recipeId }) => recipeId === recipe.id);
  // A recipe that is already on the list starts unchecked, or its ingredients would be there twice
  const isChosen = (list, recipe) => choices[recipe.id] ?? !isOnList(list, recipe);

  return (
    <AddRecipesDialog
      title={t("home.plan.add-week")}
      text={t("home.plan.add-week-text")}
      getRecipes={list => planned
        .filter(({ recipe }) => isChosen(list, recipe))
        .map(({ recipe, times }) => ({ recipeId: recipe.id, recipeIncrementQuantity: times }))}
      onClose={onClose}
    >
      {list => (
        <Stack gap={0}>
          {planned.map(({ recipe, times }) => (
            <Checkbox
              key={recipe.id}
              label={[recipe.name, times > 1 && t("home.plan.times", { n: times }), isOnList(list, recipe) && t("home.plan.on-list")].filter(Boolean).join(", ")}
              checked={isChosen(list, recipe)}
              onChange={event => setChoices({ ...choices, [recipe.id]: event.currentTarget.checked })}
              styles={{ body: { alignItems: "center" }, label: { paddingBlock: "var(--space-3)" } }}
            />
          ))}
        </Stack>
      )}
    </AddRecipesDialog>
  );
}
