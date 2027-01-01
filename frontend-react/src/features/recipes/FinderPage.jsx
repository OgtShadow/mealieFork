import { MultiSelect, Select, Stack, Switch, Text, Title } from "@mantine/core";
import { useDebouncedValue, useLocalStorage } from "@mantine/hooks";
import { useSuggestions } from "../../api/history.js";
import { useFilterOptions } from "../../api/recipes.js";
import { useSource } from "../../api/source.js";
import { t } from "../../i18n/i18n.js";
import { RecipeGrid } from "../../shared/RecipeCard.jsx";
import { Message, PageState } from "../../ui/PageState.jsx";
import { PageTitle } from "../../ui/PageTitle.jsx";

const START = { foods: [], tools: [], missing: 3, atHome: true, substitutes: true };
const names = items => items.map(({ name }) => name).join(", ");

/** Recipes for the food that is at home. */
export function FinderPage() {
  const { own } = useSource();
  const [saved, setSaved] = useLocalStorage({ key: "mealie.finder", defaultValue: START, getInitialValueInEffect: false });
  const { foods, tools, missing, atHome, substitutes } = { ...START, ...saved };
  const change = changes => setSaved(current => ({ ...START, ...current, ...changes }));
  const useHome = own && atHome;
  const [query] = useDebouncedValue({
    foods, tools, maxMissingFoods: missing, maxMissingTools: tools.length > 0 ? 0 : 5,
    includeFoodsOnHand: useHome, includeToolsOnHand: useHome, includeSubstitutions: substitutes,
  }, 400);
  const enabled = foods.length > 0 || tools.length > 0 || useHome;
  const suggestions = useSuggestions(query, enabled);

  return (
    <Stack gap="lg">
      <PageTitle>{t("home.finder.title")}</PageTitle>
      <Stack gap="md" maw="var(--width-text)">
        <Text>{t("home.finder.text")}</Text>
        <Options kind="foods" label={t("home.finder.foods")} value={foods} onChange={value => change({ foods: value })} />
        <Options kind="tools" label={t("home.edit.tools")} value={tools} onChange={value => change({ tools: value })} />
        <Select
          label={t("home.finder.missing")}
          data={[0, 1, 2, 3, 5, 10].map(count => ({ value: String(count), label: String(count) }))}
          value={String(missing)}
          onChange={value => change({ missing: Number(value) })}
          allowDeselect={false}
        />
        {own ? <Switch label={t("home.finder.at-home")} description={t("home.finder.at-home-hint")} checked={atHome} onChange={event => change({ atHome: event.currentTarget.checked })} /> : null}
        <Switch label={t("home.finder.substitutes")} checked={substitutes} onChange={event => change({ substitutes: event.currentTarget.checked })} />
      </Stack>
      {enabled ? <PageState query={suggestions}>{items => <Results items={items} />}</PageState> : <Text c="dimmed">{t("home.finder.start")}</Text>}
    </Stack>
  );
}

const Options = ({ kind, value, ...props }) => {
  const { data = [] } = useFilterOptions(kind);
  const options = data.map(({ id, name }) => ({ value: id, label: name }));
  // A chosen food could be deleted since the last visit
  return <MultiSelect data={options} value={value.filter(id => data.some(item => item.id === id))} searchable clearable limit={50} {...props} />;
};

function Results({ items }) {
  if (items.length === 0) return <Message title={t("home.recipes.none-title")} text={t("home.finder.none")} />;
  const isReady = ({ missingFoods, missingTools }) => missingFoods.length + missingTools.length === 0;
  const notes = new Map(items.map(({ recipe, missingFoods, missingTools, substitutedFoods }) => [recipe.id, [
    missingFoods.length + missingTools.length > 0 && t("home.finder.lacks", { names: names([...missingFoods, ...missingTools]) }),
    substitutedFoods.length > 0 && t("home.finder.instead", { names: substitutedFoods.map(({ food, substituteFood }) => `${food.name} → ${substituteFood.name}`).join(", ") }),
  ].filter(Boolean).join(". ")]));
  return [["home.finder.ready", items.filter(isReady)], ["home.finder.almost", items.filter(item => !isReady(item))]]
    .filter(([, group]) => group.length > 0)
    .map(([title, group]) => (
      <Stack key={title} gap="md" component="section">
        <Title order={2}>{t(title)}</Title>
        <RecipeGrid recipes={group.map(({ recipe }) => recipe)} notes={notes} />
      </Stack>
    ));
}
