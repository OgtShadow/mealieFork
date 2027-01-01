import { Button, Modal, Stack, Switch, Text, TextInput } from "@mantine/core";
import { useRef, useState } from "react";
import { useCalendarToken, useChangeCalendar } from "../../api/settings.js";
import { useUser } from "../../api/user.js";
import { locale, t } from "../../i18n/i18n.js";
import { CopyButton } from "../../ui/CopyButton.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { PageState } from "../../ui/PageState.jsx";

const MEALS = ["breakfast", "lunch", "dinner"];

/** The plan in the calendar app of a phone. */
export function CalendarButton() {
  const [opened, setOpened] = useState(false);
  return (
    <>
      <Button variant="subtle" onClick={() => setOpened(true)}>{t("home.calendar.title")}</Button>
      <Modal opened={opened} onClose={() => setOpened(false)} title={t("home.calendar.title")} closeButtonProps={{ "aria-label": t("general.close") }}>
        <Calendar />
      </Modal>
    </>
  );
}

function Calendar() {
  const { canManageHousehold } = useUser();
  const change = useChangeCalendar();
  return (
    <Stack gap="md">
      <Text>{t("home.calendar.text")}</Text>
      <PageState query={useCalendarToken()} skeleton={<div />}>
        {token => (
          <>
            {token ? <Address token={token} /> : null}
            {token || canManageHousehold ? null : <Text c="dimmed">{t("home.calendar.off")}</Text>}
            {change.isError ? <ErrorText>{t("home.recipe.save-failed")}</ErrorText> : null}
            {canManageHousehold
              ? <Button variant={token ? "outline" : "filled"} color={token ? "danger" : undefined} loading={change.isPending} onClick={() => change.mutate(!token)}>{t(token ? "home.calendar.turn-off" : "home.calendar.turn-on")}</Button>
              : null}
          </>
        )}
      </PageState>
    </Stack>
  );
}

function Address({ token }) {
  const fieldRef = useRef(null);
  const [notes, setNotes] = useState(true);
  const [times, setTimes] = useState({});
  const params = new URLSearchParams({ lang: locale });
  if (!notes) params.set("includeNotes", "false");
  const timed = MEALS.filter(meal => times[meal]);
  timed.forEach(meal => params.set(meal, times[meal]));
  if (timed.length > 0) params.set("tz", Intl.DateTimeFormat().resolvedOptions().timeZone);
  return (
    <>
      <Switch label={t("home.calendar.notes")} checked={notes} onChange={event => setNotes(event.currentTarget.checked)} />
      <Text>{t("home.calendar.times")}</Text>
      {MEALS.map(meal => (
        <TextInput key={meal} type="time" label={t(`meal-plan.${meal}`)} value={times[meal] ?? ""} onChange={event => setTimes({ ...times, [meal]: event.currentTarget.value })} />
      ))}
      <TextInput
        ref={fieldRef}
        label={t("home.calendar.address")}
        description={t("home.calendar.address-hint")}
        value={`${window.location.origin}${import.meta.env.BASE_URL}api/households/mealplans/ical/${token}?${params}`}
        readOnly
        onFocus={event => event.currentTarget.select()}
      />
      <CopyButton fieldRef={fieldRef} variant="outline" />
    </>
  );
}
