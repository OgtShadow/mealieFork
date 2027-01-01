import { Button, Modal, Stack } from "@mantine/core";
import { useState } from "react";
import { t } from "../../../i18n/i18n.js";
import { OrderList } from "../../../ui/OrderList.jsx";

/** Drags rows that are too high to drag in the form. `rows` as in OrderList. */
export function ReorderButton({ title, rows, onMove }) {
  const [opened, setOpened] = useState(false);
  if (rows.length < 2) return null;
  return (
    <>
      <Button variant="subtle" onClick={() => setOpened(true)}>{t("home.edit.reorder")}</Button>
      <Modal opened={opened} onClose={() => setOpened(false)} title={title} closeButtonProps={{ "aria-label": t("general.close") }}>
        <Stack gap="md">
          <OrderList rows={rows} onMove={onMove} />
          <Button onClick={() => setOpened(false)}>{t("home.edit.done")}</Button>
        </Stack>
      </Modal>
    </>
  );
}
