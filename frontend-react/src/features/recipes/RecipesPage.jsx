import { Button, Group, Skeleton, Stack, Text, TextInput } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { mdiMagnify } from "@mdi/js";
import { useSearchParams } from "react-router";
import { useCategories, useRecipes } from "../../api/recipes.js";
import { t } from "../../i18n/i18n.js";
import { RecipeGrid } from "../../shared/RecipeCard.jsx";
import cardClasses from "../../shared/RecipeCard.module.css";
import { Icon } from "../../ui/Icon.jsx";
import { Message, PageState } from "../../ui/PageState.jsx";
import { PageTitle } from "../../ui/PageTitle.jsx";

const skeleton = (
  <div className={cardClasses.grid}>
    {[1, 2, 3, 4, 5, 6, 7, 8].map(card => <Skeleton key={card} height={200} />)}
  </div>
);

export function RecipesPage() {
  const [params, setParams] = useSearchParams();
  const search = params.get("search") ?? "";
  const category = params.get("category") ?? "";
  const [phrase] = useDebouncedValue(search.trim(), 300);
  const recipes = useRecipes({ search: phrase, category });

  const setParam = (name, value) => setParams((current) => {
    const next = new URLSearchParams(current);
    if (value) next.set(name, value);
    else next.delete(name);
    return next;
  }, { replace: true, preventScrollReset: true });

  return (
    <Stack gap="lg">
      <PageTitle>{t("home.nav.recipes")}</PageTitle>
      <TextInput
        type="search"
        label={t("home.recipes.search")}
        value={search}
        onChange={event => setParam("search", event.currentTarget.value)}
        leftSection={<Icon path={mdiMagnify} />}
        maw="var(--width-text)"
      />
      <Categories selected={category} onSelect={slug => setParam("category", slug)} />
      <PageState query={recipes} skeleton={skeleton}>
        {({ pages }) => pages[0].total > 0 ? (
          <>
            <Text c="dimmed" role="status">{t("home.recipes.count", pages[0].total)}</Text>
            <RecipeGrid recipes={pages.flatMap(page => page.items)} />
            {recipes.hasNextPage ? (
              <Button variant="outline" loading={recipes.isFetchingNextPage} onClick={() => recipes.fetchNextPage()}>
                {t("home.recipes.more")}
              </Button>
            ) : null}
          </>
        ) : <NoRecipes filtered={!!(phrase || category)} onReset={() => setParams({}, { replace: true })} />}
      </PageState>
    </Stack>
  );
}

function NoRecipes({ filtered, onReset }) {
  if (!filtered) return <Message title={t("home.recipes.empty")} />;
  return (
    <Message
      title={t("home.recipes.none-title")}
      text={t("home.recipes.none-text")}
      action={<Button onClick={onReset}>{t("home.recipes.show-all")}</Button>}
    />
  );
}

/** Only a filter, so the page works without it when it cannot load. */
function Categories({ selected, onSelect }) {
  const { data: categories = [] } = useCategories();
  if (categories.length === 0) return null;
  return (
    <Group gap="xs">
      {[{ slug: "", name: t("home.recipes.all") }, ...categories].map(({ slug, name }) => (
        <Button key={slug} variant={slug === selected ? "light" : "default"} aria-pressed={slug === selected} onClick={() => onSelect(slug)}>
          {name}
        </Button>
      ))}
    </Group>
  );
}
