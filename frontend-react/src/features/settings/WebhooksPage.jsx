import { Text } from "@mantine/core";
import { notifiers, webhooks } from "../../api/resource.js";
import { useTestNotifier, useTestWebhook } from "../../api/settings.js";
import { t } from "../../i18n/i18n.js";
import { toLocalTime, toUtcTime } from "../../lib/utcTime.js";
import { Allowed } from "../../shared/Allowed.jsx";
import { CrudList } from "../../ui/CrudList.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { SettingsLayout } from "../../shared/SettingsLayout.jsx";

export function WebhooksPage() {
  const test = useTestWebhook();
  return (
    <Allowed to="canManageHousehold">
      <SettingsLayout title={t("settings.webhooks.webhooks")} text={t("home.settings.webhooks-text")}>
        <TestState query={test} />
        <CrudList
          resource={webhooks}
          blank={{ name: "", url: "", enabled: true, scheduledTime: toUtcTime("17:00") }}
          fields={[
            { name: "name", label: t("general.name"), required: true },
            { name: "url", type: "url", label: t("home.settings.webhook-url"), required: true },
            { name: "scheduledTime", type: "time", label: t("home.settings.time"), required: true },
            { name: "enabled", type: "switch", label: t("general.enabled") },
          ]}
          toForm={item => ({ ...item, scheduledTime: toLocalTime(item.scheduledTime) })}
          toItem={item => ({ ...item, scheduledTime: toUtcTime(item.scheduledTime) })}
          meta={({ enabled, scheduledTime }) => (enabled ? toLocalTime(scheduledTime) : t("general.disabled"))}
          menu={({ id }) => [[t("general.test"), () => test.mutate(id)]]}
          texts={{ add: t("home.settings.add-webhook"), edit: t("home.settings.edit-webhook"), empty: t("home.settings.no-webhooks"), delete: t("home.settings.delete-webhook-text") }}
        />
      </SettingsLayout>
    </Allowed>
  );
}

function TestState({ query }) {
  return (
    <>
      <Text role="status">{query.isSuccess ? t("home.settings.test-sent") : null}</Text>
      {query.isError ? <ErrorText>{t("home.settings.test-failed")}</ErrorText> : null}
    </>
  );
}

const events = () => [
  ["recipe", "home.nav.recipes"], ["mealplanEntry", "home.nav.plan"], ["shoppingList", "home.shopping.lists"], ["cookbook", "cookbook.cookbooks"],
  ["tag", "tag.tags"], ["category", "category.categories"], ["label", "home.data.labels"],
].flatMap(([event, name]) => ["Created", "Updated", "Deleted"].map(change => ({ name: event + change, label: `${t(name)}: ${t(`home.settings.event-${change.toLowerCase()}`)}` })));

export function NotifiersPage() {
  const test = useTestNotifier();
  return (
    <Allowed to="canManageHousehold">
      <SettingsLayout title={t("home.settings.notifiers")} text={t("home.settings.notifiers-text")}>
        <TestState query={test} />
        <CrudList
          resource={notifiers}
          blank={{ name: "", appriseUrl: "", enabled: true }}
          fields={(_, { id }) => [
            { name: "name", label: t("general.name"), required: true },
            // The server does not show a saved address, because it can have a password in it
            { name: "appriseUrl", label: t("home.settings.apprise-url"), hint: id ? t("home.settings.apprise-keep") : null, required: !id },
            id && { name: "enabled", type: "switch", label: t("general.enabled") },
            ...(id ? [...events(), { name: "userSignup", label: t("home.settings.event-signup") }].map(event => ({ ...event, type: "switch" })) : []),
          ]}
          toForm={({ options, ...item }) => ({ ...options, ...item, appriseUrl: "" })}
          toItem={({ appriseUrl, name, enabled, ...values }, item) => (item.id
            ? { ...item, name, enabled, appriseUrl: appriseUrl || null, options: Object.fromEntries(Object.keys(item.options).map(key => [key, values[key] ?? item.options[key]])) }
            : { name, appriseUrl })}
          meta={({ enabled, options }) => (enabled ? t("home.settings.events", Object.values(options).filter(value => value === true).length) : t("general.disabled"))}
          menu={({ id }) => [[t("general.test"), () => test.mutate(id)]]}
          texts={{ add: t("home.settings.add-notifier"), edit: t("home.settings.edit-notifier"), empty: t("home.settings.no-notifiers"), delete: t("home.settings.delete-notifier-text") }}
        />
      </SettingsLayout>
    </Allowed>
  );
}
