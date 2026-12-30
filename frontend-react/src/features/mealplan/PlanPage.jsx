import { Stack, Title } from "@mantine/core";
import { useMealPlan } from "../../api/mealplan.js";
import { t } from "../../i18n/i18n.js";
import { nextDays } from "../../lib/days.js";
import { DayList } from "../../shared/DayList.jsx";
import { PageState } from "../../ui/PageState.jsx";

export function PlanPage() {
  const days = nextDays(7);
  const query = useMealPlan(days[0], days.at(-1));
  return (
    <Stack gap="lg" maw="var(--width-text)">
      <Title>{t("home.plan.title")}</Title>
      <PageState query={query}>{entries => <DayList days={days} entries={entries} />}</PageState>
    </Stack>
  );
}
