import { Button, Modal, Stack, Textarea } from "@mantine/core";
import { useState } from "react";
import { t } from "../../../i18n/i18n.js";
import { splitLines } from "../../../lib/recipeDraft.js";

/** Adds many ingredients or steps at once from a pasted text. */
export function PasteLines({ title, onAdd }) {
  const [opened, setOpened] = useState(false);
  const [text, setText] = useState("");
  const lines = splitLines(text);
  const add = () => {
    onAdd(lines);
    setText("");
    setOpened(false);
  };
  return (
    <>
      <Button variant="subtle" onClick={() => setOpened(true)}>{t("home.edit.paste")}</Button>
      <Modal opened={opened} onClose={() => setOpened(false)} title={title} closeButtonProps={{ "aria-label": t("general.close") }}>
        <Stack gap="md">
          <Textarea label={t("home.edit.paste-label")} value={text} onChange={event => setText(event.currentTarget.value)} autosize minRows={6} maxRows={16} data-autofocus />
          <Button disabled={lines.length === 0} onClick={add}>{t("home.edit.paste-add", lines.length)}</Button>
        </Stack>
      </Modal>
    </>
  );
}
