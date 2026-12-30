import { mdiPotSteamOutline, mdiStar } from "@mdi/js";
import { Link } from "react-router";
import { recipeImageUrl, recipePath } from "../api/paths.js";
import { useUser } from "../api/user.js";
import { locale, t } from "../i18n/i18n.js";
import { formatQuantity } from "../lib/quantity.js";
import { Icon } from "../ui/Icon.jsx";
import classes from "./RecipeCard.module.css";

/** The photo of a recipe, or an icon of the same size. The name next to it says what it shows. */
export function RecipeImage({ recipe }) {
  return (
    <div className={classes.image}>
      {recipe.image ? <img src={recipeImageUrl(recipe)} alt="" loading="lazy" /> : <Icon path={mdiPotSteamOutline} size="var(--space-7)" />}
    </div>
  );
}

export function RecipeMeta({ recipe }) {
  // Mealie keeps the time as free text and adds the seconds only when it understands it
  const time = recipe.totalTimeSeconds ? t("home.minutes", { n: Math.round(recipe.totalTimeSeconds / 60) }) : recipe.totalTime;
  return (
    <p className={classes.meta}>
      {time ? <span>{time}</span> : null}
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
  const { groupSlug } = useUser();
  return (
    <ul className={classes.grid}>
      {recipes.map(recipe => (
        <li key={recipe.id}>
          <Link className={classes.card} to={recipePath(groupSlug, recipe.slug)}>
            <RecipeImage recipe={recipe} />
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
