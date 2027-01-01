import { Stack, Text, TextInput } from "@mantine/core";
import { useState } from "react";
import { Navigate, useParams } from "react-router";
import { recipesPath } from "../../api/paths.js";
import { useFilterOptions } from "../../api/recipes.js";
import { useSource } from "../../api/source.js";
import { t } from "../../i18n/i18n.js";
import { matches } from "../../lib/shoppingItems.js";
import { LinkList } from "../../shared/SettingsLayout.jsx";
import { PageState } from "../../ui/PageState.jsx";
import { PageTitle } from "../../ui/PageTitle.jsx";

const TITLES = { categories: "category.categories", tags: "tag.tags", tools: "home.edit.tools" };

/** All categories, tags or tools. Each one opens its recipes. */
export function OrganizersPage() {
  const { kind, groupSlug } = useParams();
  return TITLES[kind] ? <Organizers key={kind} kind={kind} /> : <Navigate to={`/g/${groupSlug}`} replace />;
}

function Organizers({ kind }) {
  const { groupSlug } = useSource();
  const [search, setSearch] = useState("");
  return (
    <Stack gap="lg" maw="var(--width-text)">
      <PageTitle>{t(TITLES[kind])}</PageTitle>
      <PageState query={useFilterOptions(kind)}>
        {items => items.length === 0 ? <Text c="dimmed">{t("home.data.empty")}</Text> : (
          <>
            {items.length > 10 ? <TextInput type="search" label={t("search.search")} value={search} onChange={event => setSearch(event.currentTarget.value)} /> : null}
            <LinkList links={items.filter(({ name }) => matches(name, search)).map(({ id, name }) => [recipesPath(groupSlug, { [kind]: id }), name])} />
          </>
        )}
      </PageState>
    </Stack>
  );
}
