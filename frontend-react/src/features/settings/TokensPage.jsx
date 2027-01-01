import { ActionIcon, Stack, Text, TextInput } from "@mantine/core";
import { mdiDeleteOutline } from "@mdi/js";
import { useRef, useState } from "react";
import { useCreateToken, useDeleteToken } from "../../api/settings.js";
import { useUser } from "../../api/user.js";
import { formatDate, t } from "../../i18n/i18n.js";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";
import { CopyButton } from "../../ui/CopyButton.jsx";
import { FieldsForm } from "../../ui/FieldsForm.jsx";
import { Icon } from "../../ui/Icon.jsx";
import { SettingsLayout } from "../../shared/SettingsLayout.jsx";
import classes from "../../shared/Settings.module.css";

export function TokensPage() {
  const { tokens = [] } = useUser();
  const [removed, setRemoved] = useState(null);
  const [created, setCreated] = useState(null);
  const fieldRef = useRef(null);
  const create = useCreateToken();
  const remove = useDeleteToken();
  return (
    <SettingsLayout title={t("settings.token.api-tokens")} text={t("home.settings.tokens-text")}>
      {created ? (
        <Stack gap="sm" role="status">
          <Text>{t("home.settings.token-once")}</Text>
          <TextInput ref={fieldRef} label={created.name} value={created.token} readOnly onFocus={event => event.currentTarget.select()} />
          <CopyButton fieldRef={fieldRef} variant="outline" />
        </Stack>
      ) : null}
      <FieldsForm
        key={created?.id}
        initial={{ name: "" }}
        fields={[{ name: "name", label: t("settings.token.token-name"), required: true }]}
        save={create}
        submit={t("home.settings.create-token")}
        onSaved={setCreated}
      />
      <ul className={classes.rows}>
        {tokens.map(({ id, name, createdAt }) => (
          <li key={id} className={classes.row}>
            <span>{name}{createdAt ? <Text span c="dimmed"> {formatDate(createdAt)}</Text> : null}</span>
            <ActionIcon color="danger" aria-label={t("home.edit.remove", { name })} onClick={() => setRemoved({ id, name })}><Icon path={mdiDeleteOutline} /></ActionIcon>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        opened={!!removed}
        title={t("home.crud.delete-title", { name: removed?.name ?? "" })}
        text={t("home.settings.delete-token-text")}
        action={t("general.delete")}
        loading={remove.isPending}
        error={remove.isError ? t("home.crud.delete-failed") : null}
        onConfirm={() => remove.mutate(removed.id, { onSuccess: () => setRemoved(null) })}
        onClose={() => setRemoved(null)}
      />
    </SettingsLayout>
  );
}
