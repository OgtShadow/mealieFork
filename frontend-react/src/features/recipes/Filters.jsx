import { Button, Group, MultiSelect, Select, Switch } from "@mantine/core";
import { useFilterOptions } from "../../api/recipes.js";
import { useSource } from "../../api/source.js";
import { t } from "../../i18n/i18n.js";
import { countFilters, SORTS } from "../../lib/recipeFilters.js";
import classes from "./Filters.module.css";

const LABELS = { tags: "tag.tags", tools: "tool.tools", foods: "home.recipes.foods" };

/** `sort` is null while people search, because then the best match is first. */
export function Filters({ filters, onChange, sort, onSort, onReset }) {
  const { own } = useSource();
  const sorts = Object.entries(SORTS).filter(([, { ownOnly }]) => own || !ownOnly);
  return (
    <section id="filters" aria-label={t("home.recipes.filters")} className={classes.filters}>
      {Object.entries(LABELS).map(([kind, label]) => (
        <OptionFilter key={kind} kind={kind} label={t(label)} value={filters[kind]} onChange={value => onChange({ [kind]: value })} />
      ))}
      {sort ? (
        <Select
          label={t("general.sort")}
          data={sorts.map(([value, option]) => ({ value, label: t(option.label) }))}
          value={sort}
          onChange={onSort}
          allowDeselect={false}
        />
      ) : null}
      <Group gap="md" className={classes.row}>
        {own ? <Switch label={t("home.recipes.only-favorites")} checked={filters.favorites} onChange={event => onChange({ favorites: event.currentTarget.checked })} /> : null}
        {filters.foreign ? <Switch label={t("home.recipes.link-filter")} checked onChange={() => onChange({ foreign: false })} /> : null}
        {countFilters(filters) > 0 ? <Button variant="outline" onClick={onReset}>{t("home.recipes.clear-filters")}</Button> : null}
      </Group>
    </section>
  );
}

/** Hidden when there is nothing to choose from. */
function OptionFilter({ kind, label, value, onChange }) {
  const { data: options = [] } = useFilterOptions(kind);
  if (options.length === 0) return null;
  return (
    <MultiSelect
      label={label}
      data={options.map(({ id, name }) => ({ value: id, label: name }))}
      value={value}
      onChange={onChange}
      searchable
      limit={50}
      nothingFoundMessage={t("home.recipes.none-title")}
    />
  );
}
