import { Anchor, Button, FileInput, Select, Stack, Switch, Text } from "@mantine/core";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { useDeleteReport } from "../../api/recipeImport.js";
import { useMigrate, useReport, useReports } from "../../api/settings.js";
import { formatDateTime, t } from "../../i18n/i18n.js";
import { REPORT_STATUS } from "../../shared/reportStatus.js";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { PageState } from "../../ui/PageState.jsx";
import { RowMenu } from "../../ui/RowMenu.jsx";
import { Section, SettingsLayout } from "../../shared/SettingsLayout.jsx";
import classes from "../../shared/Settings.module.css";

const KINDS = {
  mealie_alpha: "mealie-pre-v1", chowdown: "chowdown", copymethat: "copymethat", myrecipebox: "myrecipebox", nextcloud: "nextcloud",
  paprika: "paprika", plantoeat: "plantoeat", recipekeeper: "recipekeeper", tandoor: "tandoor", cookn: "cookn",
};
const FILES = { myrecipebox: ".csv", plantoeat: ".zip,.csv,.txt" };

/** Brings recipes from other apps. */
export function MigrationsPage() {
  const [kind, setKind] = useState("nextcloud");
  const [archive, setArchive] = useState(null);
  const [addMigrationTag, setAddMigrationTag] = useState(true);
  const start = useMigrate();
  const submit = (event) => {
    event.preventDefault();
    start.mutate({ migrationType: kind, archive, addMigrationTag }, { onSuccess: () => setArchive(null) });
  };
  return (
    <SettingsLayout title={t("home.settings.migrations")} text={t("home.migrations.text")}>
      <form onSubmit={submit}>
        <Stack gap="md">
          <Select label={t("home.migrations.app")} data={Object.entries(KINDS).map(([value, name]) => ({ value, label: t(`migration.${name}.title`) }))} value={kind} onChange={setKind} allowDeselect={false} />
          <Text c="dimmed">{t(`migration.${KINDS[kind]}.description-long`)}</Text>
          <FileInput label={t("home.migrations.file")} placeholder={t("home.import.choose-file")} accept={FILES[kind] ?? ".zip"} value={archive} onChange={setArchive} clearable />
          <Switch label={t("home.migrations.tag")} checked={addMigrationTag} onChange={event => setAddMigrationTag(event.currentTarget.checked)} />
          {start.isError ? <ErrorText>{t("home.migrations.failed")}</ErrorText> : null}
          <Text role="status">{start.isSuccess ? t("home.migrations.started") : null}</Text>
          <Button type="submit" disabled={!archive} loading={start.isPending}>{t("home.import.submit")}</Button>
        </Stack>
      </form>
      <Reports />
    </SettingsLayout>
  );
}

function Reports() {
  const { data = [] } = useReports("migration");
  const remove = useDeleteReport();
  if (data.length === 0) return null;
  return (
    <Section title={t("home.import.history")}>
      {remove.isError ? <ErrorText>{t("home.crud.delete-failed")}</ErrorText> : null}
      <ul className={classes.rows}>
        {data.map(({ id, name, timestamp, status }) => (
          <li key={id} className={classes.row}>
            <Anchor className={classes.link} component={Link} to={`/group/reports/${id}`}>{name}</Anchor>
            <Text c="dimmed">{formatDateTime(timestamp)}, {t(REPORT_STATUS[status])}</Text>
            <RowMenu name={name} actions={[]} onRemove={() => remove.mutate(id)} />
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function ReportPage() {
  const { id } = useParams();
  return (
    <PageState query={useReport(id)}>
      {({ name, timestamp, status, entries }) => (
        <SettingsLayout title={name} text={`${formatDateTime(timestamp)}, ${t(REPORT_STATUS[status])}`}>
          <ul className={classes.rows}>
            {entries.map(entry => (
              <li key={entry.id}>
                <Text c={entry.success ? undefined : "danger"}>{t(entry.success ? "home.migrations.ok" : "home.migrations.not-ok")}: {entry.message}</Text>
                {entry.exception ? <Text c="dimmed" size="sm" className={classes.row}>{entry.exception}</Text> : null}
              </li>
            ))}
          </ul>
        </SettingsLayout>
      )}
    </PageState>
  );
}
