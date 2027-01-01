import { ActionIcon, Button, Group, Stack, Text } from "@mantine/core";
import { mdiChevronLeft, mdiChevronRight } from "@mdi/js";
import { useSearchParams } from "react-router";
import { useHousehold } from "../../api/household.js";
import { useMealPlan } from "../../api/mealplan.js";
import { formatDays, t } from "../../i18n/i18n.js";
import { addDays, isDay, nextDays, weekStart } from "../../lib/days.js";
import { Icon } from "../../ui/Icon.jsx";
import { PageState } from "../../ui/PageState.jsx";
import { PageTitle } from "../../ui/PageTitle.jsx";
import { CalendarButton } from "./CalendarButton.jsx";
import { AddWeek } from "./AddWeek.jsx";
import { Week } from "./Week.jsx";

export function PlanPage() {
  return (
    <Stack gap="lg" maw="var(--width-text)">
      <PageTitle>{t("meal-plan.meal-planner")}</PageTitle>
      <PageState query={useHousehold()}>{({ preferences }) => <PlannedWeek firstDay={preferences?.firstDayOfWeek ?? 0} />}</PageState>
    </Stack>
  );
}

/** The week is in the address. Links of the old frontend have any day as `start`, and an `end` that is not needed here. */
function PlannedWeek({ firstDay }) {
  const [params, setParams] = useSearchParams();
  const current = weekStart(nextDays(1)[0], firstDay);
  const start = isDay(params.get("start")) ? weekStart(params.get("start"), firstDay) : current;
  const end = addDays(start, 6);
  const query = useMealPlan(start, end);
  const open = day => setParams(day === current ? {} : { start: day });

  return (
    <>
      <Group justify="space-between" gap="sm">
        <Group gap="xs">
          <ActionIcon aria-label={t("home.plan.previous-week")} onClick={() => open(addDays(start, -7))}><Icon path={mdiChevronLeft} /></ActionIcon>
          <Text role="status">{formatDays(start, end)}</Text>
          <ActionIcon aria-label={t("home.plan.next-week")} onClick={() => open(addDays(start, 7))}><Icon path={mdiChevronRight} /></ActionIcon>
        </Group>
        {start === current ? null : <Button variant="subtle" onClick={() => open(current)}>{t("home.plan.this-week")}</Button>}
      </Group>
      <PageState query={query}>
        {entries => (
          <>
            <AddWeek entries={entries} />
            <Week key={start} start={start} entries={entries} />
            <CalendarButton />
          </>
        )}
      </PageState>
    </>
  );
}
