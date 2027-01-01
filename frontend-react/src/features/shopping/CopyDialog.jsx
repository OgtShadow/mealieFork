import { Modal, SegmentedControl, Stack, Textarea } from "@mantine/core";
import { useRef, useState } from "react";
import { useCategories } from "../../api/shoppingCategories.js";
import { t } from "../../i18n/i18n.js";
import { listAsText } from "../../lib/shoppingItems.js";
import { CopyButton } from "../../ui/CopyButton.jsx";
import { itemText } from "./itemText.js";

/** Shows what is left to buy as text, for a message or a note. */
export function CopyDialog({ list, opened, onClose }) {
  return (
    <Modal opened={opened} onClose={onClose} title={t("home.shopping.copy")} closeButtonProps={{ "aria-label": t("general.close") }}>
      {opened ? <CopyText list={list} /> : null}
    </Modal>
  );
}

function CopyText({ list }) {
  const [format, setFormat] = useState("text");
  const fieldRef = useRef(null);
  const { groups } = useCategories(list).arrange(list.listItems);
  const text = listAsText(groups, { markdown: format === "markdown", other: t("home.shopping.other"), print: item => itemText(item, true) });

  return (
    <Stack gap="md">
      <SegmentedControl
        aria-label={t("home.shopping.copy-format")}
        value={format}
        onChange={setFormat}
        data={[{ value: "text", label: t("home.shopping.copy-text") }, { value: "markdown", label: "Markdown" }]}
      />
      <Textarea ref={fieldRef} label={t("home.shopping.copy-left")} value={text} readOnly autosize minRows={4} maxRows={12} />
      <CopyButton key={text} fieldRef={fieldRef} />
    </Stack>
  );
}
