import { List, Stack, Text } from "@mantine/core";
import { useServerChecks, useServerInfo, useStatistics, useTestEmail } from "../../api/admin.js";
import { t } from "../../i18n/i18n.js";
import { Allowed } from "../../shared/Allowed.jsx";
import classes from "../../shared/Settings.module.css";
import { LinkList, Section } from "../../shared/SettingsLayout.jsx";
import { FieldsForm } from "../../ui/FieldsForm.jsx";
import { PageState } from "../../ui/PageState.jsx";
import { PageTitle } from "../../ui/PageTitle.jsx";
import { AdminLayout } from "./AdminLayout.jsx";

const PAGES = [
  ["/admin/manage/users", "user.users"], ["/admin/manage/households", "household.households"], ["/admin/manage/groups", "group.groups"],
  ["/admin/backups", "home.admin.backups"], ["/admin/maintenance", "home.admin.storage"], ["/admin/site-settings", "home.admin.server"],
];

export function AdminPage() {
  return (
    <Allowed to="admin">
      <Stack gap="lg" maw="var(--width-text)">
        <PageTitle>{t("home.settings.admin")}</PageTitle>
        <LinkList links={PAGES.map(([to, name]) => [to, t(name)])} />
      </Stack>
    </Allowed>
  );
}

const Facts = ({ facts }) => (
  <dl className={classes.rows}>
    {facts.map(([name, value]) => <div key={name} className={classes.row}><dt>{t(name)}</dt><dd>{value}</dd></div>)}
  </dl>
);

export function ServerPage() {
  return (
    <AdminLayout title={t("home.admin.server")}>
      <Section title={t("home.admin.checks")}><PageState query={useServerChecks()}>{checks => <Checks checks={checks} />}</PageState></Section>
      <Section title={t("home.admin.version-title")}>
        <PageState query={useServerInfo()}>
          {info => (
            <Facts
              facts={[
                ["home.admin.version", info.version], ["home.admin.latest", info.versionLatest], ["home.admin.database", info.dbType],
                ["home.admin.scraper", info.recipeScraperVersion], ["home.admin.default-group", info.defaultGroup], ["home.admin.default-household", info.defaultHousehold],
              ]}
            />
          )}
        </PageState>
      </Section>
      <Section title={t("home.admin.statistics")}>
        <PageState query={useStatistics()}>
          {data => (
            <Facts
              facts={[
                ["home.nav.recipes", data.totalRecipes], ["home.admin.no-category", data.uncategorizedRecipes], ["home.admin.no-tag", data.untaggedRecipes],
                ["user.users", data.totalUsers], ["household.households", data.totalHouseholds], ["group.groups", data.totalGroups],
              ]}
            />
          )}
        </PageState>
      </Section>
    </AdminLayout>
  );
}

function Checks({ checks }) {
  const test = useTestEmail();
  const lines = [
    [checks.isUpToDate, "home.admin.up-to-date", "home.admin.old-version"],
    [checks.baseUrlSet, "home.admin.address-set", "home.admin.address-missing"],
    [window.isSecureContext, "home.admin.secure", "home.admin.not-secure"],
    [checks.emailReady, "home.admin.email-ready", "home.admin.email-missing"],
    // The ways to sign in that nobody turned on are not a problem
    !checks.oidcDisabled && [checks.oidcReady, "home.admin.oidc-ready", "home.admin.oidc-wrong"],
    !checks.ldapDisabled && [checks.ldapReady, "home.admin.ldap-ready", "home.admin.ldap-wrong"],
    !checks.reverseProxyAuthDisabled && [checks.reverseProxyAuthReady, "home.admin.proxy-ready", "home.admin.proxy-wrong"],
  ].filter(Boolean);
  return (
    <>
      <List>
        {lines.map(([good, yes, no]) => <List.Item key={yes}><Text c={good ? undefined : "danger"}>{t(good ? yes : no)}</Text></List.Item>)}
      </List>
      {checks.emailReady ? (
        <FieldsForm
          initial={{ email: "" }}
          fields={[{ name: "email", type: "email", label: t("home.admin.test-email"), required: true, autoComplete: "email" }]}
          save={test}
          submit={t("home.admin.send-test")}
          submitVariant="outline"
          done={t("home.settings.test-sent")}
          error={t("home.settings.test-failed")}
        />
      ) : null}
    </>
  );
}
