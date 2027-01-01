import { Select } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { useState } from "react";
import { useRecipes } from "../api/recipes.js";
import { t } from "../i18n/i18n.js";

/** Finds a recipe by its name on the server, because there can be thousands of them. */
export function RecipeSelect({ value, onChange, ...props }) {
  const [search, setSearch] = useState(value?.name ?? "");
  const [phrase] = useDebouncedValue(search.trim(), 300);
  // The field shows the chosen name, which is not a search
  const wanted = phrase === value?.name ? "" : phrase;
  const query = useRecipes(wanted ? { search: wanted } : { orderBy: "name", orderDirection: "asc" });
  const found = query.data?.pages.flatMap(page => page.items) ?? [];
  const recipes = value && !found.some(({ id }) => id === value.id) ? [value, ...found] : found;
  return (
    <Select
      label={t("general.recipe")}
      placeholder={t("home.plan.find-recipe")}
      data={recipes.map(({ id, name }) => ({ value: id, label: name }))}
      value={value?.id ?? null}
      onChange={id => onChange(recipes.find(recipe => recipe.id === id) ?? null)}
      searchable
      searchValue={search}
      onSearchChange={setSearch}
      // The server has already chosen the matching ones
      filter={({ options }) => options.filter(option => option.value !== value?.id || !wanted)}
      nothingFoundMessage={t(query.isError ? "home.error-title" : query.isFetching ? "home.loading" : "home.plan.no-recipes")}
      {...props}
    />
  );
}
