import { Stack, Title } from "@mantine/core";
import { useMealPlan } from "../../api/mealplan.js";
import { t } from "../../i18n/i18n.js";
import { nextDays } from "../../lib/days.js";
import { DayList } from "../../shared/DayList.jsx";
import { PageState } from "../../ui/PageState.jsx";

export function PlanPage() {
  const query = useMealPlan();
  return (
    <Stack gap="lg" maw="var(--width-text)">
      <Title>{t("home.plan.title")}</Title>
      <PageState query={query}>{entries => <DayList days={nextDays(7)} entries={entries} />}</PageState>
    </Stack>
  );
}
