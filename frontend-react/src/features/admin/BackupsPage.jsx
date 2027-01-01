import { Button, FileInput, Group, Stack, Text } from "@mantine/core";
import { useState } from "react";
import { useBackups, useCreateBackup, useDeleteBackup, useRestoreBackup, useUploadBackup } from "../../api/admin.js";
import { useTokenDownload } from "../../api/settings.js";
import { formatDateTime, t } from "../../i18n/i18n.js";
import classes from "../../shared/Settings.module.css";
import { Section } from "../../shared/SettingsLayout.jsx";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { PageState } from "../../ui/PageState.jsx";
import { RowMenu } from "../../ui/RowMenu.jsx";
import { AdminLayout } from "./AdminLayout.jsx";

export function BackupsPage() {
  return <AdminLayout title={t("home.admin.backups")} text={t("home.admin.backups-text")}><Backups /></AdminLayout>;
}

function Backups() {
  const [dialog, setDialog] = useState(null);
  const query = useBackups();
  const create = useCreateBackup();
  const remove = useDeleteBackup();
  const restore = useRestoreBackup();
  const download = useTokenDownload();
  const close = () => {
    restore.reset();
    remove.reset();
    setDialog(null);
  };
  return (
    <>
      <Group><Button loading={create.isPending} onClick={() => create.mutate()}>{t("home.admin.create-backup")}</Button></Group>
      <Text role="status">{create.isPending ? t("home.admin.backup-wait") : create.isSuccess ? t("home.admin.backup-done") : null}</Text>
      {create.isError || download.isError ? <ErrorText>{t("home.admin.backup-failed")}</ErrorText> : null}
      <PageState query={query}>
        {backups => backups.length === 0 ? <Text c="dimmed">{t("home.admin.no-backups")}</Text> : (
          <ul className={classes.rows}>
            {backups.map(({ name, date, size }) => (
              <li key={name} className={classes.row}>
                <div>
                  <Text>{formatDateTime(date)}, {size}</Text>
                  <Text c="dimmed" size="sm">{name}</Text>
                </div>
                <RowMenu
                  name={name}
                  actions={[[t("general.download"), () => download.mutate(`/api/admin/backups/${encodeURIComponent(name)}`)], [t("home.admin.restore"), () => setDialog({ type: "restore", name, date })]]}
                  onRemove={() => setDialog({ type: "delete", name, date })}
                />
              </li>
            ))}
          </ul>
        )}
      </PageState>
      <Upload />
      <ConfirmDialog
        opened={dialog?.type === "restore"}
        title={t("home.admin.restore-title")}
        text={dialog ? t("home.admin.restore-text", { date: formatDateTime(dialog.date) }) : ""}
        action={t("home.admin.restore")}
        loading={restore.isPending}
        error={restore.isError ? t(restore.error.response?.status === 400 ? "home.admin.restore-version" : "home.admin.restore-failed") : null}
        // Everything on the screen is old now, and the account can be gone too
        onConfirm={() => restore.mutate(dialog.name, { onSuccess: () => window.location.assign(import.meta.env.BASE_URL) })}
        onClose={close}
      />
      <ConfirmDialog
        opened={dialog?.type === "delete"}
        title={t("home.crud.delete-title", { name: dialog?.name ?? "" })}
        text={t("home.admin.delete-backup-text")}
        action={t("general.delete")}
        loading={remove.isPending}
        error={remove.isError ? t("home.crud.delete-failed") : null}
        onConfirm={() => remove.mutate(dialog.name, { onSuccess: close })}
        onClose={close}
      />
    </>
  );
}

function Upload() {
  const [file, setFile] = useState(null);
  const upload = useUploadBackup();
  const submit = (event) => {
    event.preventDefault();
    upload.mutate(file, { onSuccess: () => setFile(null) });
  };
  return (
    <Section title={t("home.admin.upload")} text={t("home.admin.upload-text")}>
      <form onSubmit={submit}>
        <Stack gap="md" align="flex-start">
          <FileInput w="100%" label={t("home.import.file")} placeholder={t("home.import.choose-file")} accept=".zip" value={file} onChange={setFile} clearable />
          {upload.isError ? <ErrorText>{t("home.edit.upload-failed")}</ErrorText> : null}
          <Button type="submit" variant="outline" disabled={!file} loading={upload.isPending}>{t("home.admin.upload-action")}</Button>
        </Stack>
      </form>
    </Section>
  );
}
