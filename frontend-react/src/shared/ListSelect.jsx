import { Select } from "@mantine/core";
import { t } from "../i18n/i18n.js";

/** Asks for a shopping list only when there is a choice. */
export function ListSelect({ lists, value, onChange }) {
  if (lists.length < 2) return null;
  return (
    <Select
      label={t("shopping-list.shopping-list")}
      data={lists.map(({ id, name }) => ({ value: id, label: name || t("shopping-list.shopping-list") }))}
      value={value}
      onChange={onChange}
      allowDeselect={false}
    />
  );
}
