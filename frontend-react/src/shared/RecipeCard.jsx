import { mdiHeart, mdiPotSteamOutline, mdiStar } from "@mdi/js";
import { Link } from "react-router";
import { recipeImageUrl, recipePath } from "../api/paths.js";
import { useFavoriteIds } from "../api/ratings.js";
import { useSource } from "../api/source.js";
import { locale, t } from "../i18n/i18n.js";
import { recipeTime } from "../lib/duration.js";
import { formatNumber } from "../lib/quantity.js";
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

export function RecipeMeta({ recipe, favorite = false }) {
  const time = recipeTime(recipe.totalTimeSeconds, recipe.totalTime, locale, "short");
  return (
    <p className={classes.meta}>
      {time ? <span>{time}</span> : null}
      {recipe.rating ? (
        <span className={classes.rating} role="img" aria-label={t("home.rating", { n: formatNumber(recipe.rating, locale) })}>
          <Icon path={mdiStar} size="1em" />
          {formatNumber(recipe.rating, locale)}
        </span>
      ) : null}
      {favorite ? <span className={classes.favorite} role="img" aria-label={t("home.recipe.favorite")}><Icon path={mdiHeart} size="1.25em" /></span> : null}
    </p>
  );
}

/** `notes` is a Map with a text for some recipes, by their ids. */
export function RecipeGrid({ recipes, notes }) {
  const { groupSlug } = useSource();
  const favorites = useFavoriteIds();
  return (
    <ul className={classes.grid}>
      {recipes.map(recipe => (
        <li key={recipe.id}>
          <Link className={classes.card} to={recipePath(groupSlug, recipe.slug)}>
            <RecipeImage recipe={recipe} />
            <div className={classes.body}>
              <h3 className={classes.name}>{recipe.name}</h3>
              <RecipeMeta recipe={recipe} favorite={favorites.has(recipe.id)} />
              {notes?.get(recipe.id) ? <p className={classes.note}>{notes.get(recipe.id)}</p> : null}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
