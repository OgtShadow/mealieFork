import { ActionIcon } from "@mantine/core";
import { mdiDeleteOutline } from "@mdi/js";
import { useState } from "react";
import { Link } from "react-router";
import { recipePath } from "../../api/paths.js";
import { useRemoveRecipe } from "../../api/shopping.js";
import { useUser } from "../../api/user.js";
import { locale, t } from "../../i18n/i18n.js";
import { formatNumber } from "../../lib/quantity.js";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";
import { Icon } from "../../ui/Icon.jsx";
import classes from "./ShoppingPage.module.css";

/** The recipes whose ingredients are on the list. Removing one takes only its part of the amounts. */
export function ListRecipes({ list }) {
  const { groupSlug } = useUser();
  const [chosen, setChosen] = useState(null);
  const remove = useRemoveRecipe(list);
  const close = () => {
    remove.reset();
    setChosen(null);
  };
  if (list.recipeReferences.length === 0) return null;
  return (
    <section>
      <h2 className={classes.label}>{t("home.shopping.recipes")}</h2>
      <ul className={classes.list}>
        {list.recipeReferences.map(reference => (
          <li key={reference.id} className={classes.item}>
            <Link to={recipePath(groupSlug, reference.recipe.slug)} className={classes.recipe}>
              {reference.recipe.name}
              {reference.recipeQuantity === 1 ? null : ` ×${formatNumber(reference.recipeQuantity, locale)}`}
            </Link>
            <ActionIcon color="danger" aria-label={t("home.shopping.remove-recipe-name", { name: reference.recipe.name })} onClick={() => setChosen(reference)}>
              <Icon path={mdiDeleteOutline} />
            </ActionIcon>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        opened={!!chosen}
        title={t("home.shopping.remove-recipe")}
        text={t("home.shopping.remove-recipe-text", { name: chosen?.recipe.name })}
        action={t("home.shopping.remove-recipe")}
        loading={remove.isPending}
        error={remove.isError ? t("home.shopping.needs-connection") : null}
        onConfirm={() => remove.mutate(chosen, { onSuccess: close })}
        onClose={close}
      />
    </section>
  );
}
