import { Stack, Text, Title } from "@mantine/core";
import { useUser } from "../../api/user.js";
import { t } from "../../i18n/i18n.js";
import { LinkList } from "../../shared/SettingsLayout.jsx";
import { PageTitle } from "../../ui/PageTitle.jsx";

/** [address, name, right that people need, also needs the advanced options] */
const sections = user => [
  ["home.settings.account", [
    ["/user/profile/edit", "home.settings.profile"],
    [`/user/${user.id}/favorites`, "home.settings.favorites"],
    ["/user/profile/api-tokens", "settings.token.api-tokens", null, true],
  ]],
  ["household.household", [
    ["/household", "home.settings.household", "canManageHousehold"],
    ["/household/members", "home.settings.members", "canManage"],
    ["/household/mealplan/settings", "home.settings.plan-rules"],
    ["/household/webhooks", "settings.webhooks.webhooks", "canManageHousehold", true],
    ["/household/notifiers", "home.settings.notifiers", "canManageHousehold", true],
  ]],
  ["home.settings.recipes", [
    [`/g/${user.groupSlug}/cookbooks`, "cookbook.cookbooks"],
    ["/group/data/foods", "home.settings.data"],
    ["/group/data/recipes", "home.settings.many-recipes"],
    ["/group/migrations", "home.settings.migrations", null, true],
  ]],
  ["group.group", [["/group", "home.settings.group", "canManage"]]],
  ["home.settings.server", [["/admin", "home.settings.admin", "admin"]]],
];

export function SettingsPage() {
  const user = useUser();
  return (
    <Stack gap="lg" maw="var(--width-text)">
      <PageTitle>{t("home.settings.title")}</PageTitle>
      {sections(user).map(([title, links]) => {
        const allowed = links.filter(([, , right, advanced]) => (!right || user[right]) && (!advanced || user.advanced));
        return allowed.length === 0 ? null : (
          <section key={title}>
            <Title order={2}>{t(title)}</Title>
            <LinkList links={allowed.map(([to, name]) => [to, t(name)])} />
          </section>
        );
      })}
      {user.advanced ? null : <Text c="dimmed">{t("home.settings.advanced-hint")}</Text>}
    </Stack>
  );
}
