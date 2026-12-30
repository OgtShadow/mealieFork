import { Button, Group, Modal, SegmentedControl, Select, Stack, Switch, Text, Textarea, TextInput } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { useState } from "react";
import { Link } from "react-router";
import { useHousehold } from "../api/household.js";
import { useRandomEntry, useSaveEntry } from "../api/mealplan.js";
import { useRecipes } from "../api/recipes.js";
import { formatDay, formatDays, formatWeekday, locale, t } from "../i18n/i18n.js";
import { isDay, nextDays, weekStart } from "../lib/days.js";
import { dayPlace, ENTRY_TYPES, weekPlace } from "../lib/mealPlan.js";
import { formatNumber } from "../lib/quantity.js";
import { parseQuantity } from "../lib/shoppingItems.js";
import { ErrorText } from "../ui/ErrorText.jsx";
import { PageState } from "../ui/PageState.jsx";

const LAST_TYPE = "mealie.plan.type";

/**
 * Plans a meal, or changes the given `entry`. With a `recipe` it plans this recipe in the given `scale`,
 * so people do not choose one. `place` is the day or the week to start with. Unmount it to forget the form.
 */
export function PlanEntryDialog({ entry, recipe, scale, place, onClose }) {
  const title = t(entry ? "home.plan.edit" : recipe ? "home.plan.add-to-plan" : "home.plan.add-meal");
  return (
    <Modal opened onClose={onClose} title={title} closeButtonProps={{ "aria-label": t("general.close") }}>
      <PageState query={useHousehold()}>
        {({ preferences }) => (
          <EntryForm
            entry={entry}
            fixedRecipe={recipe}
            startScale={entry?.recipeScale ?? scale ?? 1}
            startPlace={entry ?? place ?? dayPlace(nextDays(1)[0])}
            firstDay={preferences?.firstDayOfWeek ?? 0}
            onClose={onClose}
          />
        )}
      </PageState>
    </Modal>
  );
}

/** People think in servings, and the plan keeps how many times to cook the recipe. */
const servingsOf = recipe => recipe?.recipeServings || 1;
const toAmount = (recipe, scale) => formatNumber(servingsOf(recipe) * scale, locale);

function EntryForm({ entry, fixedRecipe, startScale, startPlace, firstDay, onClose }) {
  const [recipe, setRecipe] = useState(fixedRecipe ?? entry?.recipe ?? null);
  const [kind, setKind] = useState(entry && !entry.recipe ? "note" : "recipe");
  const [startAmount, setStartAmount] = useState(() => toAmount(recipe, startScale));
  const [amount, setAmount] = useState(startAmount);
  const [title, setTitle] = useState(entry?.title ?? "");
  const [text, setText] = useState(entry?.text ?? "");
  const [type, setType] = useState(() => entry?.entryType ?? localStorage.getItem(LAST_TYPE) ?? "dinner");
  const [date, setDate] = useState(startPlace.date);
  const [wholeWeek, setWholeWeek] = useState(!!startPlace.endDate);
  const [checked, setChecked] = useState(false);
  const save = useSaveEntry();
  const random = useRandomEntry();

  const withRecipe = kind === "recipe";
  // An untouched field may show a rounded number
  const scale = amount === startAmount ? startScale : (parseQuantity(amount) ?? 0) / servingsOf(recipe);
  const place = !isDay(date) ? null : wholeWeek ? weekPlace(weekStart(date, firstDay)) : dayPlace(date);
  const errors = {
    date: !place && t("home.plan.date-wrong"),
    recipe: withRecipe && !recipe && t("home.plan.recipe-missing"),
    amount: withRecipe && !(scale > 0) && t("home.plan.amount-wrong"),
    title: !withRecipe && !title.trim() && t("home.plan.title-missing"),
  };
  const show = name => (checked && errors[name]) || null;

  const done = () => {
    localStorage.setItem(LAST_TYPE, type);
    // From a recipe the plan is not on the screen, so the dialog says what happened
    if (!fixedRecipe) onClose();
  };
  const submit = (event) => {
    event.preventDefault();
    setChecked(true);
    if (Object.values(errors).some(Boolean)) return;
    const changes = {
      ...place,
      entryType: type,
      recipeId: withRecipe ? recipe.id : null,
      recipeScale: withRecipe ? scale : 1,
      title: withRecipe ? entry?.title ?? "" : title.trim(),
      text: text.trim(),
    };
    save.mutate({ entry, changes }, { onSuccess: done });
  };
  const chooseRecipe = (next) => {
    setRecipe(next);
    // Another recipe may count in other servings, so go back to one whole recipe
    const base = toAmount(next, 1);
    setStartAmount(base);
    setAmount(base);
  };

  if (fixedRecipe && save.isSuccess) {
    const when = wholeWeek ? formatDays(place.date, place.endDate) : `${formatWeekday(date)}, ${formatDay(date)}`;
    return (
      <Stack gap="md">
        <Text role="status">{t("home.plan.added", { when })}</Text>
        <Group justify="flex-end" gap="sm">
          <Button variant="outline" component={Link} to={`/household/mealplan/planner/view?start=${date}`}>{t("home.plan.open")}</Button>
          <Button data-autofocus onClick={onClose}>{t("general.close")}</Button>
        </Group>
      </Stack>
    );
  }
  return (
    <form onSubmit={submit} noValidate>
      <Stack gap="md">
        {fixedRecipe ? <Text fw="bold">{fixedRecipe.name}</Text> : (
          <SegmentedControl
            aria-label={t("home.plan.what")}
            value={kind}
            onChange={setKind}
            data={[{ value: "recipe", label: t("general.recipe") }, { value: "note", label: t("home.plan.note") }]}
          />
        )}
        {withRecipe ? (
          <>
            {fixedRecipe ? null : <RecipeSelect value={recipe} onChange={chooseRecipe} error={show("recipe")} />}
            <TextInput
              label={t(recipe?.recipeServings ? "home.plan.servings" : "home.plan.batches")}
              inputMode="decimal"
              value={amount}
              onChange={event => setAmount(event.currentTarget.value)}
              error={show("amount")}
            />
          </>
        ) : <TextInput label={t("home.plan.title")} value={title} onChange={event => setTitle(event.currentTarget.value)} error={show("title")} />}
        <Select
          label={t("meal-plan.meal-type")}
          data={ENTRY_TYPES.map(value => ({ value, label: t(`meal-plan.${value}`) }))}
          value={type}
          onChange={setType}
          allowDeselect={false}
          maxDropdownHeight={400}
        />
        <div>
          <TextInput
            type="date"
            label={t("general.date")}
            description={place ? (wholeWeek ? t("home.plan.whole-week-dates", { days: formatDays(place.date, place.endDate) }) : formatWeekday(date)) : null}
            value={date}
            onChange={event => setDate(event.currentTarget.value)}
            error={show("date")}
          />
          <Switch label={t("meal-plan.plan-for-the-whole-week")} checked={wholeWeek} onChange={event => setWholeWeek(event.currentTarget.checked)} />
        </div>
        <Textarea label={t("home.plan.details")} value={text} onChange={event => setText(event.currentTarget.value)} autosize minRows={1} maxRows={6} />
        {save.isError ? <ErrorText>{t("home.recipe.save-failed")}</ErrorText> : null}
        {random.isError ? <RandomError error={random.error} /> : null}
        <Group justify="flex-end" gap="sm">
          {/* The rules of the plan choose the recipe, so it needs only the day and the type */}
          {withRecipe && !recipe && !entry ? (
            <Button variant="outline" loading={random.isPending} disabled={!place || save.isPending} onClick={() => random.mutate({ ...place, entryType: type }, { onSuccess: done })}>
              {t("home.plan.random")}
            </Button>
          ) : null}
          <Button type="submit" loading={save.isPending} disabled={random.isPending}>{t(entry ? "general.save" : "home.plan.add")}</Button>
        </Group>
      </Stack>
    </form>
  );
}

export const RandomError = ({ error }) =>
  <ErrorText>{t(error.response?.status === 404 ? "home.plan.no-match" : "home.recipe.save-failed")}</ErrorText>;

/** Finds a recipe by its name on the server, because there can be thousands of them. */
function RecipeSelect({ value, onChange, error }) {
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
      error={error}
      data-autofocus
    />
  );
}
