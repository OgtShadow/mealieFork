import { Anchor, Button, Group, Stack, Text } from "@mantine/core";
import { useSessionStorage } from "@mantine/hooks";
import { lazy, Suspense, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { useLastMade } from "../../api/history.js";
import { recipesPath } from "../../api/paths.js";
import { useRecipe } from "../../api/recipes.js";
import { useSource } from "../../api/source.js";
import { formatDate, locale, t } from "../../i18n/i18n.js";
import { recipeTime } from "../../lib/duration.js";
import { formatNumber } from "../../lib/quantity.js";
import { RecipeImage } from "../../shared/RecipeCard.jsx";
import { SafeMarkdown } from "../../shared/SafeMarkdown.jsx";
import { Message, PageState } from "../../ui/PageState.jsx";
import { PageTitle } from "../../ui/PageTitle.jsx";
import { AddToPlan } from "./AddToPlan.jsx";
import { AddToShopping } from "./AddToShopping.jsx";
import { Amount } from "./Amount.jsx";
import { Comments } from "./Comments.jsx";
import { Extras } from "./Extras.jsx";
import { Ingredients } from "./Ingredients.jsx";
import { Opinion } from "./Opinion.jsx";
import { RecipeMenu } from "./RecipeMenu.jsx";
import classes from "./RecipePage.module.css";
import { ShareButton } from "./ShareButton.jsx";
import { Steps } from "./Steps.jsx";
import { convertIngredients, UnitSystem, useUnitSystem } from "./UnitSystem.jsx";
import { useWakeLock } from "./useWakeLock.js";

// Most visits only read a recipe
const RecipeEditor = lazy(async () => ({ default: (await import("./editor/RecipeEditor.jsx")).RecipeEditor }));

export function RecipePage() {
  const { slug } = useParams();
  const { own } = useSource();
  const [params] = useSearchParams();
  // Links from the old frontend use ?edit=true and ?parse=true
  const editing = own && (params.get("edit") === "true" || params.get("parse") === "true");
  return (
    <PageState query={useRecipe(slug)}>
      {recipe => recipe
        ? editing ? <Suspense><RecipeEditor key={slug} recipe={recipe} /></Suspense> : <Recipe key={slug} recipe={recipe} />
        : <Message title={t("home.recipe.missing")} action={<Button component={Link} to="/">{t("home.nav.recipes")}</Button>} />}
    </PageState>
  );
}

/** Also for guests and for shared links, where there is nobody to rate, plan and shop. */
export function Recipe({ recipe }) {
  const { shareId } = useParams();
  const own = useSource().own && !shareId;
  const [params, setParams] = useSearchParams();
  // Links from the old frontend use ?cook=true and ?cook=false
  const cooking = params.has("cook") && params.get("cook") !== "false";
  const checks = useChecks(recipe.id);
  useWakeLock(cooking);

  // Many imported recipes do not say how much they give
  const base = recipe.recipeServings || recipe.recipeYieldQuantity || 1;
  // The meal plan opens a recipe with its planned scale
  const [amount, setAmount] = useState(() => base * (Number(params.get("scale")) > 0 ? Number(params.get("scale")) : 1));
  const scale = amount / base;
  const [system, setSystem] = useUnitSystem();
  const ingredients = convertIngredients(recipe.recipeIngredient, system, scale);

  const toggleCooking = () => {
    if (cooking) checks.clear();
    setParams((current) => {
      if (cooking) current.delete("cook");
      else current.set("cook", "1");
      return current;
    }, { replace: true });
  };

  return (
    <article className={cooking ? `${classes.recipe} ${classes.cooking}` : classes.recipe}>
      <header className={classes.header}>
        {cooking ? null : <div className={recipe.image ? classes.image : `${classes.image} ${classes.screenOnly}`}><RecipeImage recipe={recipe} /></div>}
        <Stack gap="sm" align="flex-start">
          <PageTitle>{recipe.name}</PageTitle>
          {cooking ? null : <Summary recipe={recipe} scale={scale} own={own} />}
          <Group gap="sm" align="flex-start">
            <Button variant={cooking ? "outline" : "filled"} onClick={toggleCooking}>
              {t(cooking ? "home.recipe.stop-cooking" : "home.recipe.cook")}
            </Button>
            {/* The key brings the button back when the recipe was added with another amount */}
            {own && !cooking ? <AddToShopping key={scale} recipe={recipe} scale={scale} /> : null}
            {own && !cooking ? <AddToPlan recipe={recipe} scale={scale} /> : null}
            {own && !cooking ? <ShareButton recipe={recipe} /> : null}
            {own && !cooking ? <RecipeMenu recipe={recipe} scale={scale} /> : null}
          </Group>
        </Stack>
      </header>

      <Ingredients items={ingredients} scale={scale} checks={cooking ? checks : null}>
        <Group gap="sm" my="sm">
          <Amount recipe={recipe} value={amount} onChange={setAmount} />
          <UnitSystem items={recipe.recipeIngredient} value={system} onChange={setSystem} />
        </Group>
      </Ingredients>
      <Steps steps={recipe.recipeInstructions} ingredients={ingredients} scale={scale} checks={cooking ? checks : null} />
      <Extras recipe={recipe} cooking={cooking} />
      {own && !cooking && !recipe.settings?.disableComments ? <div className={classes.screenOnly}><Comments recipe={recipe} /></div> : null}
    </article>
  );
}

function Summary({ recipe, scale, own }) {
  const { groupSlug, shareId } = useParams();
  const facts = [
    [t("recipe.total-time"), recipeTime(recipe.totalTimeSeconds, recipe.totalTime, locale)],
    [t("recipe.prep-time"), recipeTime(recipe.prepTimeSeconds, recipe.prepTime, locale)],
    [t("recipe.perform-time"), recipeTime(recipe.performTimeSeconds, recipe.performTime, locale)],
    // Without servings the yield is on the button that changes the amount
    [t("recipe.yield"), recipe.recipeServings ? [formatNumber(recipe.recipeYieldQuantity * scale, locale), recipe.recipeYield].filter(Boolean).join(" ") : ""],
  ].filter(([, value]) => value);

  return (
    <>
      {recipe.description ? <SafeMarkdown>{recipe.description}</SafeMarkdown> : null}
      {facts.length > 0 ? (
        <dl className={classes.facts}>
          {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      ) : null}
      {/* A shared link opens only this recipe */}
      {shareId ? null : <Organizers groupSlug={groupSlug} recipe={recipe} />}
      {own ? <div className={classes.screenOnly}><Opinion recipe={recipe} /></div> : null}
      {own ? <LastMade slug={recipe.slug} /> : null}
    </>
  );
}

/** Only a hint, so the page works without it when it cannot load. */
function LastMade({ slug }) {
  const { data } = useLastMade(slug);
  return data ? <Text c="dimmed" className={classes.screenOnly}>{t("home.history.last", { date: formatDate(data) })}</Text> : null;
}

function Organizers({ groupSlug, recipe }) {
  const links = [
    ...recipe.recipeCategory.map(({ id, name }) => ({ name, to: recipesPath(groupSlug, { categories: id }) })),
    ...recipe.tags.map(({ id, name }) => ({ name, to: recipesPath(groupSlug, { tags: id }) })),
  ];
  if (links.length === 0) return null;
  return (
    <Group gap="md" className={classes.screenOnly}>
      {links.map(({ name, to }) => <Anchor key={to} className={classes.organizer} component={Link} to={to}>{name}</Anchor>)}
    </Group>
  );
}

/** Ticked ingredients and steps. They survive a reload, because phones close pages in the background. */
function useChecks(recipeId) {
  const [ids, setIds] = useSessionStorage({ key: `mealie.cook.${recipeId}`, defaultValue: [], getInitialValueInEffect: false });
  return {
    has: id => ids.includes(id),
    toggle: id => setIds(current => (current.includes(id) ? current.filter(other => other !== id) : [...current, id])),
    clear: () => setIds([]),
  };
}
