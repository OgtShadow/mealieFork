import { Button, Group, Stack, Text, Title } from "@mantine/core";
import { Link } from "react-router";
import { useMealPlan } from "../../api/mealplan.js";
import { recipePath } from "../../api/paths.js";
import { useForgottenRecipes } from "../../api/recipes.js";
import { useUser } from "../../api/user.js";
import { formatDay, formatWeekday, t } from "../../i18n/i18n.js";
import { entriesOn, nextDays } from "../../lib/days.js";
import { DayList } from "../../shared/DayList.jsx";
import { RecipeGrid, RecipeImage, RecipeMeta } from "../../shared/RecipeCard.jsx";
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
            <TodayMeals entries={entriesOn(entries, today)} />
            <section>
              <Title order={2}>{t("home.today.next")}</Title>
              <DayList days={next} entries={entries} />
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

function TodayMeals({ entries }) {
  const { groupSlug } = useUser();
  if (entries.length === 0) {
    return <Message title={t("home.today.nothing")} action={<Button component={Link} to="/">{t("home.today.choose")}</Button>} />;
  }
  return entries.map(({ id, entryType, recipe, title, text }) => (
    <article key={id} className={recipe ? `${classes.meal} ${classes.withImage}` : classes.meal}>
      {recipe ? <RecipeImage recipe={recipe} /> : null}
      <Stack gap="xs" align="flex-start" className={classes.body}>
        <Text c="dimmed" size="sm">{t(`meal-plan.${entryType}`)}</Text>
        <Title order={2}>{recipe?.name ?? (title || text)}</Title>
        {recipe ? (
          <>
            <RecipeMeta recipe={recipe} />
            <Group gap="sm" mt="sm">
              <Button component={Link} to={`${recipePath(groupSlug, recipe.slug)}?cook=1`}>{t("home.recipe.cook")}</Button>
              <Button component={Link} to={recipePath(groupSlug, recipe.slug)} variant="outline">{t("general.recipe")}</Button>
            </Group>
          </>
        ) : null}
      </Stack>
    </article>
  ));
}
