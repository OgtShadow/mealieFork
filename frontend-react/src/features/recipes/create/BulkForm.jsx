import { ActionIcon, Anchor, Button, Stack, Text, Textarea, Title } from "@mantine/core";
import { mdiDeleteOutline } from "@mdi/js";
import { useState } from "react";
import { Link } from "react-router";
import { useDeleteReport, useImportMany } from "../../../api/recipeImport.js";
import { useReports } from "../../../api/settings.js";
import { formatDate, t } from "../../../i18n/i18n.js";
import { splitLines } from "../../../lib/recipeDraft.js";
import { isWebAddress } from "../../../lib/webAddress.js";
import { REPORT_STATUS } from "../../../shared/reportStatus.js";
import { ErrorText } from "../../../ui/ErrorText.jsx";
import { Icon } from "../../../ui/Icon.jsx";
import classes from "./Create.module.css";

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
  const { data: reports = [] } = useReports("bulk_import");
  const remove = useDeleteReport();
  if (reports.length === 0) return null;
  return (
    <section>
      <Title order={2}>{t("home.import.history")}</Title>
      {remove.isError ? <ErrorText>{t("home.shopping.needs-connection")}</ErrorText> : null}
      <ul className={classes.reports}>
        {reports.map(({ id, timestamp, status }) => (
          <li key={id}>
            <Anchor className={classes.way} component={Link} to={`/group/reports/${id}`}>{formatDate(timestamp)}: {t(REPORT_STATUS[status])}</Anchor>
            {/* Only a log entry: the recipes stay */}
            <ActionIcon color="danger" aria-label={t("home.edit.remove", { name: formatDate(timestamp) })} onClick={() => remove.mutate(id)}><Icon path={mdiDeleteOutline} /></ActionIcon>
          </li>
        ))}
      </ul>
    </section>
  );
}
