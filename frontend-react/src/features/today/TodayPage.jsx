import { Button, Group, Stack, Text, Title } from "@mantine/core";
import { useState } from "react";
import { Link } from "react-router";
import { useMealPlan, useSaveEntry } from "../../api/mealplan.js";
import { plannedRecipePath } from "../../api/paths.js";
import { useForgottenRecipes } from "../../api/recipes.js";
import { useUser } from "../../api/user.js";
import { formatDay, formatWeekday, t } from "../../i18n/i18n.js";
import { nextDays } from "../../lib/days.js";
import { dayPlace, entriesIn, weekEntries } from "../../lib/mealPlan.js";
import { DayRow, Days, entryName, Meals, MealText, NoMeals } from "../../shared/DayRow.jsx";
import { PlanEntryDialog } from "../../shared/PlanEntryDialog.jsx";
import { RecipeGrid, RecipeImage, RecipeMeta } from "../../shared/RecipeCard.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { Message, PageState } from "../../ui/PageState.jsx";
import { PageTitle } from "../../ui/PageTitle.jsx";
import classes from "./TodayPage.module.css";

export function TodayPage() {
  const days = nextDays(4);
  const [today, ...next] = days;
  // Both queries start at once, neither waits for the other
  const plan = useMealPlan(today, days.at(-1));
  const forgotten = useForgottenRecipes();

  return (
    <Stack gap="xl">
      <div>
        <PageTitle>{t("home.nav.today")}</PageTitle>
        <Text c="dimmed">{`${formatWeekday(today)}, ${formatDay(today)}`}</Text>
      </div>
      <PageState query={plan}>
        {entries => (
          <>
            <TodayMeals entries={entriesIn(entries, dayPlace(today))} />
            <WeekMeals entries={weekEntries(entries, today, today)} today={today} />
            <section>
              <Title order={2}>{t("home.today.next")}</Title>
              <Days>
                {next.map(day => <DayRow key={day} date={day}><DayMeals entries={entriesIn(entries, dayPlace(day))} /></DayRow>)}
              </Days>
              <Button mt="md" variant="outline" component={Link} to="/household/mealplan/planner/view">{t("home.today.whole-plan")}</Button>
            </section>
          </>
        )}
      </PageState>
      {/* Only an extra, so it stays hidden while it loads, after an error and when nothing was cooked yet */}
      {forgotten.data?.length > 0 ? (
        <section>
          <Title order={2} mb="md">{t("home.today.forgotten")}</Title>
          <RecipeGrid recipes={forgotten.data} />
        </section>
      ) : null}
    </Stack>
  );
}

function DayMeals({ entries }) {
  if (entries.length === 0) return <NoMeals />;
  return <Meals>{entries.map(entry => <li key={entry.id}><MealText entry={entry} /></li>)}</Meals>;
}

/** Meals that are planned for this week without a day */
function WeekMeals({ entries, today }) {
  const save = useSaveEntry();
  if (entries.length === 0) return null;
  return (
    <section>
      <Title order={2}>{t("home.today.this-week")}</Title>
      {save.isError ? <ErrorText>{t("home.recipe.save-failed")}</ErrorText> : null}
      <ul className={classes.week}>
        {entries.map(entry => (
          <li key={entry.id}>
            <MealText entry={entry} />
            <Button
              variant="outline"
              aria-label={`${t("home.today.cook-today")}: ${entryName(entry)}`}
              loading={save.isPending && save.variables.entry.id === entry.id}
              onClick={() => save.mutate({ entry, changes: dayPlace(today) })}
            >
              {t("home.today.cook-today")}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PlanToday() {
  const [opened, setOpened] = useState(false);
  return (
    <>
      <Message title={t("home.today.nothing")} action={<Button onClick={() => setOpened(true)}>{t("home.today.plan")}</Button>} />
      {opened ? <PlanEntryDialog onClose={() => setOpened(false)} /> : null}
    </>
  );
}

function TodayMeals({ entries }) {
  const { groupSlug } = useUser();
  if (entries.length === 0) return <PlanToday />;
  return entries.map((entry) => {
    const { id, entryType, recipe, title, text } = entry;
    return (
      <article key={id} className={recipe ? `${classes.meal} ${classes.withImage}` : classes.meal}>
        {recipe ? <RecipeImage recipe={recipe} /> : null}
        <Stack gap="xs" align="flex-start" className={classes.body}>
          <Text c="dimmed" size="sm">{t(`meal-plan.${entryType}`)}</Text>
          <Title order={2}>{entryName(entry)}</Title>
          {text && (recipe || title) ? <Text className={classes.text}>{text}</Text> : null}
          {recipe ? (
            <>
              <RecipeMeta recipe={recipe} />
              <Group gap="sm" mt="sm">
                <Button component={Link} to={plannedRecipePath(groupSlug, entry, true)}>{t("home.recipe.cook")}</Button>
                <Button component={Link} to={plannedRecipePath(groupSlug, entry)} variant="outline">{t("general.recipe")}</Button>
              </Group>
            </>
          ) : null}
        </Stack>
      </article>
    );
  });
}
