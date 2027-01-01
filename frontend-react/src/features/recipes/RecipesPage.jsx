import { Button, Group, Stack, TextInput } from "@mantine/core";
import { useDebouncedValue, useDisclosure, useLocalStorage } from "@mantine/hooks";
import { mdiMagnify, mdiPlus, mdiTune } from "@mdi/js";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { createRecipePath } from "../../api/paths.js";
import { useFilterOptions, useRecipes } from "../../api/recipes.js";
import { useSource } from "../../api/source.js";
import { useUser } from "../../api/user.js";
import { t } from "../../i18n/i18n.js";
import { changeFilters, countFilters, readFilters, toQuery } from "../../lib/recipeFilters.js";
import { RecipeResults } from "../../shared/RecipeResults.jsx";
import { Icon } from "../../ui/Icon.jsx";
import { Message } from "../../ui/PageState.jsx";
import { PageTitle } from "../../ui/PageTitle.jsx";
import { Filters } from "./Filters.jsx";

export function RecipesPage() {
  const [params, setParams] = useSearchParams();
  const [sort, setSort] = useLocalStorage({ key: "mealie.recipes.sort", defaultValue: "name", getInitialValueInEffect: false });
  // One order for the whole visit, or the next page would repeat recipes
  const [seed] = useState(() => String(Math.random()));
  const [filtersOpen, { toggle: toggleFilters }] = useDisclosure(false);
  const userId = useUser()?.id;
  const { own, groupSlug } = useSource();
  const search = params.get("search") ?? "";
  const [phrase] = useDebouncedValue(search.trim(), 300);
  const filters = readFilters(params);
  const active = countFilters(filters);
  const recipes = useRecipes(toQuery(params, { search: phrase, sort, seed, userId }));

  const change = changes => setParams(current => changeFilters(current, changes), { replace: true, preventScrollReset: true });

  return (
    <Stack gap="lg">
      <Group justify="space-between" gap="sm">
        <PageTitle>{t("home.nav.recipes")}</PageTitle>
        {own ? <Button component={Link} to={createRecipePath(groupSlug, "url")} leftSection={<Icon path={mdiPlus} />}>{t("home.import.add")}</Button> : null}
      </Group>
      <Group gap="sm" align="flex-end">
        <TextInput
          type="search"
          label={t("home.recipes.search")}
          value={search}
          onChange={event => change({ search: event.currentTarget.value })}
          leftSection={<Icon path={mdiMagnify} />}
          flex="1 1 14rem"
          maw="var(--width-text)"
        />
        <Button variant={active > 0 ? "light" : "default"} leftSection={<Icon path={mdiTune} />} aria-expanded={filtersOpen} aria-controls="filters" onClick={toggleFilters}>
          {active > 0 ? t("home.recipes.filters-active", { n: active }) : t("home.recipes.filters")}
        </Button>
      </Group>
      {filtersOpen ? <Filters filters={filters} onChange={change} sort={phrase ? null : sort} onSort={setSort} onReset={() => setParams({}, { replace: true })} /> : null}
      <Categories selected={filters.categories} onSelect={categories => change({ categories })} />
      <RecipeResults query={recipes} empty={<NoRecipes own={own} filtered={!!phrase || active > 0} onReset={() => setParams({}, { replace: true })} />} />
    </Stack>
  );
}

function NoRecipes({ own, filtered, onReset }) {
  if (!filtered) return <Message title={t("home.recipes.empty")} text={own ? t("home.import.first") : null} />;
  return (
    <Message
      title={t("home.recipes.none-title")}
      text={t("home.recipes.none-text")}
      action={<Button variant="outline" onClick={onReset}>{t("home.recipes.show-all")}</Button>}
    />
  );
}

/** Only a filter, so the page works without it when it cannot load. */
function Categories({ selected, onSelect }) {
  const { data: categories = [] } = useFilterOptions("categories");
  if (categories.length === 0) return null;
  const isSelected = id => (id ? selected.includes(id) : selected.length === 0);
  return (
    <Group gap="xs">
      {[{ id: "", name: t("home.recipes.all") }, ...categories].map(({ id, name }) => (
        <Button key={id} variant={isSelected(id) ? "light" : "default"} aria-pressed={isSelected(id)} onClick={() => onSelect(id ? [id] : [])}>
          {name}
        </Button>
      ))}
    </Group>
  );
}
