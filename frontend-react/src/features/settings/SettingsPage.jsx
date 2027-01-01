import { Stack, Text, Title } from "@mantine/core";
import { useUser } from "../../api/user.js";
import { t } from "../../i18n/i18n.js";
import { PageList } from "../../shared/PageList.jsx";
import classes from "../../shared/Settings.module.css";
import { settingsPages } from "../../shared/settingsPages.js";
import { PageTitle } from "../../ui/PageTitle.jsx";

export function SettingsPage() {
  const user = useUser();
  return (
    <Stack gap="lg">
      <PageTitle>{t("home.settings.title")}</PageTitle>
      <div className={classes.groups}>
        {settingsPages(user).map(({ title, pages }) => (
          <section key={title}>
            <Title order={2} className={classes.groupTitle}>{t(title)}</Title>
            <PageList pages={pages} />
          </section>
        ))}
      </div>
      {user.advanced ? null : <Text c="dimmed">{t("home.settings.advanced-hint")}</Text>}
    </Stack>
  );
}
