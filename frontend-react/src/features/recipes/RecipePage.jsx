import { ActionIcon, Button, Checkbox, Group, Stack, Text, Title } from "@mantine/core";
import { mdiMinus, mdiPlus } from "@mdi/js";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { useRecipe } from "../../api/recipes.js";
import { useAddRecipe } from "../../api/shopping.js";
import { locale, t } from "../../i18n/i18n.js";
import { ingredientText } from "../../lib/quantity.js";
import { RecipeImage, RecipeMeta } from "../../shared/RecipeCard.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { Icon } from "../../ui/Icon.jsx";
import { Message, PageState } from "../../ui/PageState.jsx";
import { PageTitle } from "../../ui/PageTitle.jsx";
import classes from "./RecipePage.module.css";

export function RecipePage() {
  const { slug } = useParams();
  return (
    <PageState query={useRecipe(slug)}>
      {recipe => recipe
        ? <Recipe key={slug} recipe={recipe} />
        : <Message title={t("home.recipe.missing")} action={<Button component={Link} to="/">{t("home.nav.recipes")}</Button>} />}
    </PageState>
  );
}

function Recipe({ recipe }) {
  const [params, setParams] = useSearchParams();
  const cooking = params.has("cook");
  const addRecipe = useAddRecipe();
  const [servings, setServings] = useState(recipe.recipeServings);
  const changeServings = (value) => {
    setServings(value);
    // The recipe was added with the old number of servings
    addRecipe.reset();
  };
  useWakeLock(cooking);

  // Many imported recipes do not say how many servings they give
  const scale = recipe.recipeServings ? servings / recipe.recipeServings : 1;

  return (
    <article className={cooking ? `${classes.recipe} ${classes.cooking}` : classes.recipe}>
      <header className={classes.header}>
        {cooking ? null : <div className={classes.image}><RecipeImage recipe={recipe} /></div>}
        <Stack gap="sm" align="flex-start">
          <PageTitle>{recipe.name}</PageTitle>
          {cooking ? null : <Text>{recipe.description}</Text>}
          <RecipeMeta recipe={recipe} />
          <Group gap="sm">
            <Button variant={cooking ? "outline" : "filled"} onClick={() => setParams(cooking ? {} : { cook: "1" }, { replace: true })}>
              {t(cooking ? "home.recipe.stop-cooking" : "home.recipe.cook")}
            </Button>
            {cooking ? null : (
              <Button variant="outline" loading={addRecipe.isPending} disabled={addRecipe.isSuccess} onClick={() => addRecipe.mutate({ recipeId: recipe.id, scale })}>
                {t(addRecipe.isSuccess ? "home.recipe.added" : "home.recipe.add")}
              </Button>
            )}
          </Group>
          {addRecipe.isError ? <ErrorText>{t("home.recipe.add-failed")}</ErrorText> : null}
        </Stack>
      </header>

      <section aria-labelledby="ingredients">
        <Title order={2} id="ingredients">{t("recipe.ingredients")}</Title>
        {recipe.recipeServings ? <Servings value={servings} onChange={changeServings} /> : null}
        <ul className={classes.ingredients}>
          {recipe.recipeIngredient.map(item => <li key={item.referenceId}>{ingredientText(item, scale, locale)}</li>)}
        </ul>
      </section>

      <section aria-labelledby="steps">
        <Title order={2} id="steps">{t("recipe.instructions")}</Title>
        <ol className={classes.steps}>
          {recipe.recipeInstructions.map((step, index) => <Step key={step.id} step={step} number={index + 1} cooking={cooking} />)}
        </ol>
      </section>
    </article>
  );
}

function Servings({ value, onChange }) {
  return (
    <Group gap="xs" my="sm">
      <ActionIcon aria-label={t("home.recipe.fewer")} disabled={value <= 1} onClick={() => onChange(value - 1)}><Icon path={mdiMinus} /></ActionIcon>
      <span role="status">{t("home.recipe.servings", value)}</span>
      <ActionIcon aria-label={t("home.recipe.more")} onClick={() => onChange(value + 1)}><Icon path={mdiPlus} /></ActionIcon>
    </Group>
  );
}

function Step({ step, number, cooking }) {
  const [done, setDone] = useState(false);
  return (
    <li className={classes.step} data-done={cooking && done}>
      {cooking ? (
        <Checkbox
          size="lg"
          classNames={{ body: classes.stepBody, labelWrapper: classes.stepLabel }}
          checked={done}
          onChange={event => setDone(event.currentTarget.checked)}
          label={step.text}
        />
      ) : (
        <>
          <span className={classes.number} aria-hidden="true">{number}</span>
          <p>{step.text}</p>
        </>
      )}
    </li>
  );
}

/** Keeps the screen on. The browser drops the lock when the page is hidden, so ask again afterwards. */
function useWakeLock(active) {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return;
    let lock;
    let stopped = false;
    const request = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        lock = await navigator.wakeLock.request("screen");
        if (stopped) lock.release();
      }
      catch {
        // Not allowed, for example in battery saving mode. Cooking still works.
      }
    };
    request();
    document.addEventListener("visibilitychange", request);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", request);
      lock?.release();
    };
  }, [active]);
}
