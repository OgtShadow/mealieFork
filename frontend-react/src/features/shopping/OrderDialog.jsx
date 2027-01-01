import { Button, Group, Modal, Stack, Text } from "@mantine/core";
import { useState } from "react";
import { useCategories, useOrderCategories } from "../../api/shoppingCategories.js";
import { useItemActions, useOrderLabels } from "../../api/shopping.js";
import { t } from "../../i18n/i18n.js";
import { moveItems } from "../../lib/shoppingItems.js";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { OrderList } from "../../ui/OrderList.jsx";
import { itemText } from "./itemText.js";

const TITLES = { labels: "shopping-list.reorder-labels", categories: "home.shopping.order-categories", items: "home.shopping.order-items" };

/** Sets the order of the labels or the own categories, as the shelves go in the shop, or of the items under each of them. The categories need no `list`. */
export function OrderDialog({ list, what, onClose }) {
  return (
    <Modal
      opened={!!what}
      onClose={onClose}
      title={what ? t(TITLES[what]) : null}
      closeButtonProps={{ "aria-label": t("general.close") }}
    >
      {what === "labels" ? <Labels list={list} onDone={onClose} /> : null}
      {what === "categories" ? <Categories list={list} onDone={onClose} /> : null}
      {what === "items" ? <Items list={list} onDone={onClose} /> : null}
    </Modal>
  );
}

const sortBy = (rows, ids) => ids.map(id => rows.find(row => row.id === id));

function Labels({ list, onDone }) {
  // A copy, because the list refreshes itself while people work on the order
  const [settings, setSettings] = useState(() => list.labelSettings.toSorted((a, b) => a.position - b.position));
  const save = useOrderLabels();
  return (
    <Stack gap="md">
      <Text>{t("home.shopping.order-labels-text")}</Text>
      <OrderList
        rows={settings.map(({ id, label }) => ({ id, name: label.name, color: label.color }))}
        onMove={ids => setSettings(sortBy(settings, ids))}
      />
      {save.isError ? <ErrorText>{t("home.shopping.needs-connection")}</ErrorText> : null}
      <SaveButton loading={save.isPending} onClick={() => save.mutate({ id: list.id, settings }, { onSuccess: onDone })} />
    </Stack>
  );
}

function Categories({ list, onDone }) {
  const { categories } = useCategories(list);
  const [rows, setRows] = useState(categories);
  const save = useOrderCategories();
  return (
    <Stack gap="md">
      <Text>{t("home.shopping.order-categories-text")}</Text>
      <OrderList rows={rows} onMove={ids => setRows(sortBy(rows, ids))} />
      {save.isError ? <ErrorText>{t("home.shopping.needs-connection")}</ErrorText> : null}
      <SaveButton loading={save.isPending} onClick={() => save.mutate(rows.map(({ id }) => id), { onSuccess: onDone })} />
    </Stack>
  );
}

function Items({ list, onDone }) {
  const { arrange } = useCategories(list);
  const [groups, setGroups] = useState(() => arrange(list.listItems).groups);
  const actions = useItemActions(list);
  const save = () => {
    groups.flatMap(({ items }) => moveItems(items)).forEach(({ item, position }) => actions.update(item, { position }));
    onDone();
  };
  return (
    <Stack gap="md">
      {groups.map(({ label, items }, index) => (
        <section key={label?.id ?? ""}>
          <Text component="h3" fw="bold">{label?.name ?? t("home.shopping.other")}</Text>
          <OrderList
            rows={items.map(item => ({ id: item.id, name: itemText(item) }))}
            onMove={ids => setGroups(groups.with(index, { label, items: sortBy(items, ids) }))}
          />
        </section>
      ))}
      <SaveButton onClick={save} />
    </Stack>
  );
}

const SaveButton = props => <Group justify="flex-end"><Button {...props}>{t("general.save")}</Button></Group>;
