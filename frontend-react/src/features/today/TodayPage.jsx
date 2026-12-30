import { Button, Group, Stack, Text, Title } from "@mantine/core";
import { Link } from "react-router";
import { useMealPlan } from "../../api/mealplan.js";
import { recipePath } from "../../api/paths.js";
import { useRecipes } from "../../api/recipes.js";
import { formatDay, formatWeekday, t } from "../../i18n/i18n.js";
import { nextDays } from "../../lib/days.js";
import { DayList } from "../../shared/DayList.jsx";
import { RecipeGrid, RecipeImage, RecipeMeta } from "../../shared/RecipeCard.jsx";
import { Message, PageState } from "../../ui/PageState.jsx";
import classes from "./TodayPage.module.css";

export function TodayPage() {
  // Both queries start at once, neither waits for the other
  const plan = useMealPlan();
  const recipes = useRecipes();
  const [today, ...next] = nextDays(4);

  return (
    <Stack gap="xl">
      <div>
        <Title>{t("home.nav.today")}</Title>
        <Text c="dimmed">{`${formatWeekday(today)}, ${formatDay(today)}`}</Text>
      </div>
      <PageState query={plan}>
        {entries => (
          <>
            <TodayMeals entries={entries.filter(entry => entry.date === today)} />
            <section>
              <Title order={2}>{t("home.today.next")}</Title>
              <DayList days={next} entries={entries} />
            </section>
          </>
        )}
      </PageState>
      <section>
        <Title order={2} mb="md">{t("home.today.forgotten")}</Title>
        {/* The query must sort by the date of last cooking once the API is connected */}
        <PageState query={recipes}>{list => <RecipeGrid recipes={list.slice(0, 4)} />}</PageState>
      </section>
    </Stack>
  );
}

function TodayMeals({ entries }) {
  if (entries.length === 0) {
    return <Message title={t("home.today.nothing")} action={<Button component={Link} to="/">{t("home.today.choose")}</Button>} />;
  }
  return entries.map(({ id, entryType, recipe }) => (
    <article key={id} className={classes.meal}>
      <RecipeImage />
      <Stack gap="xs" align="flex-start" className={classes.body}>
        <Text c="dimmed" size="sm">{t(`meal-plan.${entryType}`)}</Text>
        <Title order={2}>{recipe.name}</Title>
        <RecipeMeta recipe={recipe} />
        <Group gap="sm" mt="sm">
          <Button component={Link} to={`${recipePath(recipe.slug)}?cook=1`}>{t("home.recipe.cook")}</Button>
          <Button component={Link} to={recipePath(recipe.slug)} variant="outline">{t("general.recipe")}</Button>
        </Group>
      </Stack>
    </article>
  ));
}
