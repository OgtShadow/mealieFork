import { Anchor, Button, Group, PasswordInput, Stack, Text } from "@mantine/core";
import { useState } from "react";
import { useCategorySet, useRemoveAiKey, useSaveAiKey } from "../../api/shoppingCategories.js";
import { t } from "../../i18n/i18n.js";
import { Section } from "../../shared/SettingsLayout.jsx";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";

const KEYS_URL = "https://aistudio.google.com/apikey";

/** The Gemini key of this person. The server never gives it back, so the page only knows that there is one. */
export function AiKeySection() {
  const { data: set } = useCategorySet();
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const remove = useRemoveAiKey();
  const closeRemove = () => {
    remove.reset();
    setRemoving(false);
  };
  if (!set) return null;

  return (
    <Section title={t("home.shopping.ai-title")} text={t("home.shopping.ai-text")}>
      {set.hasAiKey && !editing ? (
        <>
          <Text>{t("home.shopping.ai-key-saved")}</Text>
          <Group gap="sm">
            <Button variant="outline" onClick={() => setEditing(true)}>{t("home.shopping.ai-key-change")}</Button>
            <Button variant="outline" color="danger" onClick={() => setRemoving(true)}>{t("home.shopping.ai-key-remove")}</Button>
          </Group>
        </>
      ) : <KeyForm onDone={() => setEditing(false)} onCancel={set.hasAiKey ? () => setEditing(false) : null} />}
      <ConfirmDialog
        opened={removing}
        title={t("home.shopping.ai-key-remove")}
        text={t("home.shopping.ai-key-remove-text")}
        action={t("general.delete")}
        loading={remove.isPending}
        error={remove.isError ? t("home.shopping.needs-connection") : null}
        onConfirm={() => remove.mutate(undefined, { onSuccess: closeRemove })}
        onClose={closeRemove}
      />
    </Section>
  );
}

function KeyForm({ onDone, onCancel }) {
  const [key, setKey] = useState("");
  const save = useSaveAiKey();
  const status = save.error?.response?.status;
  const submit = (event) => {
    event.preventDefault();
    if (key.trim()) save.mutate(key.trim(), { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit}>
      <Stack gap="md">
        <PasswordInput
          label={t("home.shopping.ai-key")}
          description={<>{t("home.shopping.ai-key-hint")} <Anchor href={KEYS_URL} target="_blank" rel="noreferrer" fz="inherit">{t("home.shopping.ai-key-get")}</Anchor></>}
          value={key}
          onChange={event => setKey(event.currentTarget.value)}
          // Not the password of Mealie, so the browser must not fill it in or offer to save it
          autoComplete="off"
          visibilityToggleButtonProps={{ "aria-label": t("home.shopping.ai-key-show") }}
        />
        <Text c="dimmed">{t("home.shopping.ai-privacy")}</Text>
        {save.isError ? <ErrorText>{t([400, 422].includes(status) ? "home.shopping.ai-key-wrong" : "home.shopping.ai-no-answer")}</ErrorText> : null}
        <Group gap="sm">
          <Button type="submit" disabled={!key.trim()} loading={save.isPending}>{t("general.save")}</Button>
          {onCancel ? <Button variant="outline" onClick={onCancel}>{t("general.cancel")}</Button> : null}
        </Group>
      </Stack>
    </form>
  );
}
