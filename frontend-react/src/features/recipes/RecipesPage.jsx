import { Button, Group, Skeleton, Stack, Text, TextInput, Title } from "@mantine/core";
import { mdiMagnify } from "@mdi/js";
import { useDeferredValue } from "react";
import { useSearchParams } from "react-router";
import { useRecipes } from "../../api/recipes.js";
import { t } from "../../i18n/i18n.js";
import { RecipeGrid } from "../../shared/RecipeCard.jsx";
import cardClasses from "../../shared/RecipeCard.module.css";
import { Icon } from "../../ui/Icon.jsx";
import { Message, PageState } from "../../ui/PageState.jsx";

const skeleton = (
  <div className={cardClasses.grid}>
    {[1, 2, 3, 4, 5, 6, 7, 8].map(card => <Skeleton key={card} height={200} />)}
  </div>
);

export function RecipesPage() {
  const query = useRecipes();
  const [params, setParams] = useSearchParams();
  const search = params.get("search") ?? "";
  const category = params.get("category") ?? "";

  const setParam = (name, value) => setParams((current) => {
    const next = new URLSearchParams(current);
    if (value) next.set(name, value);
    else next.delete(name);
    return next;
  }, { replace: true, preventScrollReset: true });

  return (
    <Stack gap="lg">
      <Title>{t("home.nav.recipes")}</Title>
      <TextInput
        type="search"
        label={t("home.recipes.search")}
        value={search}
        onChange={event => setParam("search", event.currentTarget.value)}
        leftSection={<Icon path={mdiMagnify} />}
        maw="var(--width-text)"
      />
      <PageState query={query} skeleton={skeleton}>
        {recipes => (
          <Results
            recipes={recipes}
            search={search}
            category={category}
            onCategory={value => setParam("category", value)}
            onReset={() => setParams({}, { replace: true })}
          />
        )}
      </PageState>
    </Stack>
  );
}

function Results({ recipes, search, category, onCategory, onReset }) {
  const phrase = useDeferredValue(search).trim().toLocaleLowerCase();
  const categories = [...new Set(recipes.flatMap(recipe => recipe.recipeCategory.map(({ name }) => name)))];
  const found = recipes.filter(recipe => matches(recipe, phrase, category));

  return (
    <>
      <Group gap="xs">
        {["", ...categories].map(name => (
          <Button key={name} variant={name === category ? "light" : "default"} aria-pressed={name === category} onClick={() => onCategory(name)}>
            {name || t("home.recipes.all")}
          </Button>
        ))}
      </Group>
      {found.length > 0 ? (
        <>
          <Text c="dimmed" role="status">{t("home.recipes.count", found.length)}</Text>
          <RecipeGrid recipes={found} />
        </>
      ) : (
        <Message
          title={t("home.recipes.none-title")}
          text={t("home.recipes.none-text")}
          action={<Button onClick={onReset}>{t("home.recipes.show-all")}</Button>}
        />
      )}
    </>
  );
}

function matches(recipe, phrase, category) {
  if (category && !recipe.recipeCategory.some(({ name }) => name === category)) return false;
  return [recipe.name, ...recipe.recipeIngredient.map(({ food }) => food?.name ?? "")]
    .some(text => text.toLocaleLowerCase().includes(phrase));
}
