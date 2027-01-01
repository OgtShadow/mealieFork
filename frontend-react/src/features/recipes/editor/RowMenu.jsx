import { ActionIcon, Button, Menu, Modal, Stack } from "@mantine/core";
import { mdiDotsVertical } from "@mdi/js";
import { useState } from "react";
import { t } from "../../../i18n/i18n.js";
import { Icon } from "../../../ui/Icon.jsx";
import { OrderList } from "../../../ui/OrderList.jsx";

/** The menu of an ingredient, a step or a note. `actions` are [text, function] pairs, or null for one that is not possible. */
export function RowMenu({ name, actions, onRemove }) {
  return (
    <Menu position="bottom-end" width={240}>
      <Menu.Target>
        <ActionIcon aria-label={t("home.plan.actions", { name })}><Icon path={mdiDotsVertical} /></ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        {actions.filter(Boolean).map(([text, run]) => <Menu.Item key={text} onClick={run}>{text}</Menu.Item>)}
        <Menu.Divider />
        {/* Nothing is lost before people save the form */}
        <Menu.Item color="danger" onClick={onRemove}>{t("general.delete")}</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}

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
