import { Stack, Switch } from "@mantine/core";
import { useState } from "react";
import { Navigate } from "react-router";
import { useSource } from "../../api/source.js";
import { t } from "../../i18n/i18n.js";
import { PageTitle } from "../../ui/PageTitle.jsx";
import { Timeline } from "./Timeline.jsx";

export function TimelinePage() {
  const { own } = useSource();
  const [onlyCooked, setOnlyCooked] = useState(true);
  // Another group has no history for this user
  if (!own) return <Navigate to="/" replace />;
  return (
    <Stack gap="lg" maw="var(--width-text)">
      <PageTitle>{t("home.history.title")}</PageTitle>
      <Switch label={t("home.history.only-cooked")} checked={onlyCooked} onChange={event => setOnlyCooked(event.currentTarget.checked)} />
      <Timeline onlyCooked={onlyCooked} />
    </Stack>
  );
}
