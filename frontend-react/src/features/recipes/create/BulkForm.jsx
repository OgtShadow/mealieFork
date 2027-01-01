import { ActionIcon, Button, Stack, Text, Textarea, Title } from "@mantine/core";
import { mdiDeleteOutline } from "@mdi/js";
import { useState } from "react";
import { useDeleteReport, useImportMany, useImportReports } from "../../../api/recipeImport.js";
import { formatDate, t } from "../../../i18n/i18n.js";
import { splitLines } from "../../../lib/recipeDraft.js";
import { isWebAddress } from "../../../lib/webAddress.js";
import { ErrorText } from "../../../ui/ErrorText.jsx";
import { Icon } from "../../../ui/Icon.jsx";
import classes from "./Create.module.css";

const STATUS = { "in-progress": "home.import.running", "success": "home.import.succeeded", "failure": "home.import.failed", "partial": "home.import.partial" };

export function BulkForm() {
  const [text, setText] = useState("");
  const start = useImportMany();
  const lines = [...new Set(splitLines(text))];
  const wrong = lines.filter(line => !isWebAddress(line));
  const submit = (event) => {
    event.preventDefault();
    if (wrong.length === 0) start.mutate(lines, { onSuccess: () => setText("") });
  };
  return (
    <>
      <form onSubmit={submit}>
        <Stack gap="md" align="stretch">
          <Textarea label={t("home.import.addresses")} value={text} onChange={event => setText(event.currentTarget.value)} error={wrong.length > 0 ? t("home.import.lines-wrong", { line: wrong[0] }) : null} autosize minRows={5} maxRows={16} />
          <Button type="submit" disabled={lines.length === 0} loading={start.isPending}>{t("home.import.submit-many", lines.length)}</Button>
          <Text role="status">{start.isSuccess ? t("home.import.started") : null}</Text>
          {start.isError ? <ErrorText>{t("home.shopping.needs-connection")}</ErrorText> : null}
        </Stack>
      </form>
      <Reports />
    </>
  );
}

function Reports() {
  const { data: reports = [] } = useImportReports();
  const remove = useDeleteReport();
  if (reports.length === 0) return null;
  return (
    <section>
      <Title order={2}>{t("home.import.history")}</Title>
      {remove.isError ? <ErrorText>{t("home.shopping.needs-connection")}</ErrorText> : null}
      <ul className={classes.reports}>
        {reports.map(({ id, timestamp, status }) => (
          <li key={id}>
            <span>{formatDate(timestamp)}: {t(STATUS[status] ?? "home.import.running")}</span>
            {/* Only a log entry: the recipes stay */}
            <ActionIcon color="danger" aria-label={t("home.edit.remove", { name: formatDate(timestamp) })} onClick={() => remove.mutate(id)}><Icon path={mdiDeleteOutline} /></ActionIcon>
          </li>
        ))}
      </ul>
    </section>
  );
}
