import { mdiPotSteamOutline, mdiStar } from "@mdi/js";
import { Link } from "react-router";
import { recipePath } from "../api/paths.js";
import { locale, t } from "../i18n/i18n.js";
import { formatQuantity } from "../lib/quantity.js";
import { Icon } from "../ui/Icon.jsx";
import classes from "./RecipeCard.module.css";

/** Placeholder until the API client is connected and can give the photo address. */
export function RecipeImage() {
  return (
    <div className={classes.image}>
      <Icon path={mdiPotSteamOutline} size="var(--space-7)" />
    </div>
  );
}

export function RecipeMeta({ recipe }) {
  return (
    <p className={classes.meta}>
      {recipe.totalTimeSeconds ? <span>{t("home.minutes", { n: Math.round(recipe.totalTimeSeconds / 60) })}</span> : null}
      {recipe.rating ? (
        <span className={classes.rating} role="img" aria-label={t("home.rating", { n: formatQuantity(recipe.rating, 1, locale) })}>
          <Icon path={mdiStar} size="1em" />
          {formatQuantity(recipe.rating, 1, locale)}
        </span>
      ) : null}
    </p>
  );
}

export function RecipeGrid({ recipes }) {
  return (
    <ul className={classes.grid}>
      {recipes.map(recipe => (
        <li key={recipe.id}>
          <Link className={classes.card} to={recipePath(recipe.slug)}>
            <RecipeImage />
            <div className={classes.body}>
              <h3 className={classes.name}>{recipe.name}</h3>
              <RecipeMeta recipe={recipe} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
