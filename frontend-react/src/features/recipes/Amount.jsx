import { ActionIcon, Group } from "@mantine/core";
import { mdiMinus, mdiPlus } from "@mdi/js";
import { locale, t } from "../../i18n/i18n.js";
import { formatNumber } from "../../lib/quantity.js";
import { Icon } from "../../ui/Icon.jsx";

/** Scales the recipe: by servings, by what it gives ("12 muffinek"), or as a whole ("×2"). */
export function Amount({ recipe, value, onChange }) {
  const counted = recipe.recipeServings || recipe.recipeYieldQuantity;
  const step = counted ? 1 : 0.5;
  return (
    <Group gap="xs" my="sm">
      <ActionIcon aria-label={t("home.recipe.fewer")} disabled={value - step <= 0} onClick={() => onChange(value - step)}><Icon path={mdiMinus} /></ActionIcon>
      <span role="status">{amountText(recipe, value)}</span>
      <ActionIcon aria-label={t("home.recipe.more")} onClick={() => onChange(value + step)}><Icon path={mdiPlus} /></ActionIcon>
    </Group>
  );
}

function amountText({ recipeServings, recipeYieldQuantity, recipeYield }, value) {
  if (recipeServings) return t("home.recipe.servings", value);
  if (recipeYieldQuantity) return `${formatNumber(value, locale)} ${recipeYield ?? ""}`;
  return t("home.recipe.batches", { n: formatNumber(value, locale) });
}
