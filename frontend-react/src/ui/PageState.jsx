import { Button, Skeleton, Stack, Text, Title } from "@mantine/core";
import { t } from "../i18n/i18n.js";

export function Message({ title, text, action }) {
  return (
    <Stack align="flex-start" gap="sm" py="xl" role="status">
      <Title order={2}>{title}</Title>
      {text ? <Text c="dimmed">{text}</Text> : null}
      {action}
    </Stack>
  );
}

/** Shows the loading or error state of a query, and the content once there is data. */
export function PageState({ query, skeleton, children }) {
  if (query.data !== undefined) return children(query.data);
  if (query.error?.response?.status === 403) {
    return <Message title={t("home.no-access-title")} text={t("home.no-access-text")} />;
  }
  if (query.isError) {
    return (
      <Message
        title={t("home.error-title")}
        text={t("home.error-text")}
        action={<Button onClick={() => query.refetch()}>{t("home.retry")}</Button>}
      />
    );
  }
  return <div aria-busy="true" aria-label={t("home.loading")}>{skeleton ?? <Rows />}</div>;
}

function Rows() {
  return (
    <Stack gap="sm">
      {[1, 2, 3, 4, 5].map(row => <Skeleton key={row} height="var(--size-touch)" />)}
    </Stack>
  );
}
