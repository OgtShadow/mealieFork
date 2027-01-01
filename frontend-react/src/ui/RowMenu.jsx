import { ActionIcon, Menu } from "@mantine/core";
import { mdiDotsVertical } from "@mdi/js";
import { t } from "../i18n/i18n.js";
import { Icon } from "./Icon.jsx";

/** The menu of one row of a list. `actions` are [text, function] pairs, or null for one that is not possible. */
export function RowMenu({ name, actions, onRemove }) {
  return (
    <Menu position="bottom-end" width={240}>
      <Menu.Target>
        <ActionIcon aria-label={t("home.plan.actions", { name })}><Icon path={mdiDotsVertical} /></ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        {actions.filter(Boolean).map(([text, run]) => <Menu.Item key={text} onClick={run}>{text}</Menu.Item>)}
        {onRemove ? <Menu.Divider /> : null}
        {onRemove ? <Menu.Item color="danger" onClick={onRemove}>{t("general.delete")}</Menu.Item> : null}
      </Menu.Dropdown>
    </Menu>
  );
}
