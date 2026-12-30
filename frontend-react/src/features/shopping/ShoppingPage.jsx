import { ActionIcon, Button, Checkbox, Group, Stack, Text, TextInput } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { mdiPencilOutline } from "@mdi/js";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { rememberList, useItemActions, useShoppingList, useSyncState } from "../../api/shopping.js";
import { locale, t } from "../../i18n/i18n.js";
import { ingredientParts } from "../../lib/quantity.js";
import { arrangeItems } from "../../lib/shoppingItems.js";
import { SafeInlineMarkdown } from "../../shared/SafeMarkdown.jsx";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";
import { Icon } from "../../ui/Icon.jsx";
import { Message, PageState } from "../../ui/PageState.jsx";
import { PageTitle } from "../../ui/PageTitle.jsx";
import { ItemEditor } from "./ItemEditor.jsx";
import { ListMenu } from "./ListMenu.jsx";
import classes from "./ShoppingPage.module.css";

export function ShoppingPage() {
  const { listId } = useParams();
  const query = useShoppingList(listId);
  if (query.error?.response?.status === 404) {
    return <Message title={t("home.shopping.missing")} action={<Button component={Link} to="/shopping-lists">{t("home.shopping.other-list")}</Button>} />;
  }
  return <PageState query={query}>{list => <ShoppingList key={listId} list={list} offline={query.isError} />}</PageState>;
}

function ShoppingList({ list, offline }) {
  const actions = useItemActions(list);
  const [editedId, setEditedId] = useState(null);
  const { groups, inCart } = arrangeItems(list.listItems, list.labelSettings);
  const left = list.listItems.length - inCart.length;
  const recipeNames = new Map(list.recipeReferences.map(({ recipeId, recipe }) => [recipeId, recipe.name]));
  const listProps = { recipeNames, onEdit: setEditedId, onCheck: (item, checked) => actions.update(item, { checked }) };

  useEffect(() => rememberList(list.id), [list.id]);

  return (
    <Stack gap="lg" className={classes.page}>
      <Group justify="space-between" align="flex-start" gap="sm">
        <PageTitle>{list.name || t("shopping-list.shopping-list")}</PageTitle>
        <ListMenu list={list} />
      </Group>
      <SyncState offline={offline} onDrop={actions.dropRejected} />
      <AddItem onAdd={actions.add} />
      <Text c="dimmed" role="status">{t(list.listItems.length > 0 ? "home.shopping.left" : "home.shopping.empty", left)}</Text>
      {groups.map(({ label, items }) => (
        <ItemList key={label?.id ?? ""} title={label?.name ?? t("home.shopping.other")} color={label?.color} items={items} {...listProps} />
      ))}
      {inCart.length > 0 ? (
        <ItemList title={t("home.shopping.in-cart")} items={inCart} {...listProps}>
          <RemoveChecked count={inCart.length} onRemove={() => actions.remove(inCart)} />
        </ItemList>
      ) : null}
      <ItemEditor
        item={list.listItems.find(item => item.id === editedId)}
        labels={list.labelSettings.map(({ label }) => label)}
        onSave={(changes) => {
          if (Object.keys(changes).length > 0) actions.update({ id: editedId }, changes);
          setEditedId(null);
        }}
        onRemove={() => {
          actions.remove([{ id: editedId }]);
          setEditedId(null);
        }}
        onClose={() => setEditedId(null)}
      />
    </Stack>
  );
}

/** Never pretends that a waiting change is saved. */
function SyncState({ offline, onDrop }) {
  const { connected, waiting, rejected } = useSyncState();
  const cutOff = offline || (!connected && waiting > 0);
  return (
    <div role="status" className={classes.sync}>
      {cutOff ? <p className={classes.warning}>{t("home.shopping.offline")} {waiting > 0 ? t("home.shopping.waiting", waiting) : null}</p> : null}
      {rejected > 0 ? (
        <div className={classes.warning}>
          <p>{t("home.shopping.rejected", rejected)}</p>
          <Button variant="outline" onClick={onDrop}>{t("home.shopping.drop-rejected")}</Button>
        </div>
      ) : null}
    </div>
  );
}

/** On a phone the field is at the bottom, within reach of the thumb. */
function AddItem({ onAdd }) {
  const [name, setName] = useState("");
  const submit = (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    onAdd(name.trim());
    setName("");
  };
  return (
    <form onSubmit={submit} className={classes.add}>
      <TextInput
        className={classes.field}
        label={t("home.shopping.item")}
        placeholder={t("home.shopping.placeholder")}
        value={name}
        onChange={event => setName(event.currentTarget.value)}
        autoComplete="off"
      />
      <Button type="submit">{t("home.shopping.add")}</Button>
    </form>
  );
}

function RemoveChecked({ count, onRemove }) {
  const [opened, { open, close }] = useDisclosure(false);
  return (
    <>
      <Button variant="outline" color="danger" mt="md" onClick={open}>{t("home.shopping.remove-checked")}</Button>
      <ConfirmDialog
        opened={opened}
        title={t("home.shopping.remove-checked")}
        text={t("home.shopping.remove-checked-text", count)}
        action={t("general.delete")}
        onConfirm={() => { close(); onRemove(); }}
        onClose={close}
      />
    </>
  );
}

function ItemList({ title, color, items, recipeNames, onCheck, onEdit, children }) {
  return (
    <section>
      <h2 className={classes.label}>
        {/* The label color is chosen by the user, so it is data, not a token */}
        {color ? <span className={classes.dot} style={{ backgroundColor: color }} /> : null}
        {title}
      </h2>
      <ul className={classes.list}>
        {items.map((item) => {
          const { amount, name, note } = ingredientParts(item, 1, locale);
          const text = [name, note].filter(Boolean).join(" ");
          const recipes = (item.recipeReferences ?? []).map(({ recipeId }) => recipeNames.get(recipeId)).filter(Boolean).join(", ");
          return (
            <li key={item.id} className={classes.item} data-checked={item.checked}>
              <Checkbox
                className={classes.check}
                classNames={{ body: classes.checkBody, labelWrapper: classes.checkLabel, label: classes.checkText }}
                checked={!!item.checked}
                onChange={event => onCheck(item, event.currentTarget.checked)}
                label={(
                  <>
                    <span className={classes.name}>
                      {name} {note ? <SafeInlineMarkdown>{note}</SafeInlineMarkdown> : null}
                      {recipes && !item.checked ? <span className={classes.recipes}>{recipes}</span> : null}
                    </span>
                    <span className={classes.quantity}>{amount}</span>
                  </>
                )}
              />
              <ActionIcon aria-label={t("home.shopping.edit-item", { name: text })} onClick={() => onEdit(item.id)}><Icon path={mdiPencilOutline} /></ActionIcon>
            </li>
          );
        })}
      </ul>
      {children}
    </section>
  );
}
