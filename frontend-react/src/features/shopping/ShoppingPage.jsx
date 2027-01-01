import { ActionIcon, Button, Checkbox, Group, Stack, Text, TextInput } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { mdiClose, mdiMagnify, mdiPencilOutline } from "@mdi/js";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { useCategories, useRememberCategory } from "../../api/shoppingCategories.js";
import { rememberList, useItemActions, useShoppingList, useSyncState } from "../../api/shopping.js";
import { locale, t } from "../../i18n/i18n.js";
import { ingredientParts } from "../../lib/quantity.js";
import { matches } from "../../lib/shoppingItems.js";
import { SafeInlineMarkdown } from "../../shared/SafeMarkdown.jsx";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";
import { Icon } from "../../ui/Icon.jsx";
import { Message, PageState } from "../../ui/PageState.jsx";
import { PageTitle } from "../../ui/PageTitle.jsx";
import { ItemEditor } from "./ItemEditor.jsx";
import { ListMenu } from "./ListMenu.jsx";
import { AiProposals } from "./AiProposals.jsx";
import { ListRecipes } from "./ListRecipes.jsx";
import { itemText } from "./itemText.js";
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
  const own = useCategories(list);
  const rememberCategory = useRememberCategory();
  const [editedId, setEditedId] = useState(null);
  // null: the search is closed
  const [search, setSearch] = useState(null);
  const searching = !!search?.trim();
  const recipeNames = new Map(list.recipeReferences.map(({ recipeId, recipe }) => [recipeId, recipe.name]));
  const isFound = item =>
    matches([itemText(item), ...(item.recipeReferences ?? []).map(({ recipeId }) => recipeNames.get(recipeId))].join(" "), search.trim());
  const shown = searching ? list.listItems.filter(isFound) : list.listItems;
  const { groups, inCart } = own.arrange(shown);
  const left = list.listItems.filter(item => !item.checked).length;
  const listProps = { recipeNames, onEdit: setEditedId, onCheck: (item, checked) => actions.update(item, { checked }) };

  useEffect(() => rememberList(list.id), [list.id]);

  return (
    <Stack gap="lg" className={classes.page}>
      <Group justify="space-between" align="flex-start" gap="sm">
        <PageTitle>{list.name || t("shopping-list.shopping-list")}</PageTitle>
        <Group gap="xs">
          <ActionIcon aria-label={t(search === null ? "home.shopping.search" : "home.shopping.close-search")} onClick={() => setSearch(search === null ? "" : null)}>
            <Icon path={search === null ? mdiMagnify : mdiClose} />
          </ActionIcon>
          <ListMenu list={list} />
        </Group>
      </Group>
      <SyncState offline={offline} onDrop={actions.dropRejected} />
      {search === null ? null : (
        <TextInput
          type="search"
          autoFocus
          label={t("home.shopping.search")}
          value={search}
          onChange={event => setSearch(event.currentTarget.value)}
          onKeyDown={event => event.key === "Escape" && setSearch(null)}
        />
      )}
      {/* The search could hide the new item */}
      <AddItem onAdd={(name) => { actions.add(name); setSearch(null); }} />
      <Text c="dimmed" role="status">
        {searching ? t("home.shopping.found", shown.length) : t(list.listItems.length > 0 ? "home.shopping.left" : "home.shopping.empty", left)}
      </Text>
      {groups.map(({ label, items }) => (
        <ItemList key={label?.id ?? ""} title={label?.name ?? t("home.shopping.other")} color={label?.color} items={items} {...listProps} />
      ))}
      {searching ? null : <AiProposals items={list.listItems} categories={own.categories} onReplaceFood={(item, food) => actions.update(item, { food, foodId: food.id })} />}
      {inCart.length > 0 ? (
        <ItemList title={t("home.shopping.in-cart")} items={inCart} {...listProps}>
          {/* These work on all checked items, also on the ones that the search hides */}
          {searching ? null : (
            <Group gap="sm" mt="md">
              <Uncheck count={inCart.length} onUncheck={() => inCart.forEach(item => actions.update(item, { checked: false }))} />
              <RemoveChecked count={inCart.length} onRemove={() => actions.remove(inCart)} />
            </Group>
          )}
        </ItemList>
      ) : null}
      {searching ? null : <ListRecipes list={list} />}
      <ItemEditor
        item={list.listItems.find(item => item.id === editedId)}
        labels={list.labelSettings.map(({ label }) => label)}
        own={own}
        onSave={(changes, category) => {
          if (category) rememberCategory(category.item, category.id);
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

function Uncheck({ count, onUncheck }) {
  const [opened, { open, close }] = useDisclosure(false);
  return (
    <>
      <Button variant="outline" onClick={open}>{t("shopping-list.uncheck-all-items")}</Button>
      <ConfirmDialog
        opened={opened}
        title={t("shopping-list.uncheck-all-items")}
        text={t("home.shopping.uncheck-text", count)}
        action={t("shopping-list.uncheck-all-items")}
        color="brand"
        onConfirm={() => { close(); onUncheck(); }}
        onClose={close}
      />
    </>
  );
}

function RemoveChecked({ count, onRemove }) {
  const [opened, { open, close }] = useDisclosure(false);
  return (
    <>
      <Button variant="outline" color="danger" onClick={open}>{t("home.shopping.remove-checked")}</Button>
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
              <ActionIcon aria-label={t("home.shopping.edit-item", { name: itemText(item) })} onClick={() => onEdit(item.id)}><Icon path={mdiPencilOutline} /></ActionIcon>
            </li>
          );
        })}
      </ul>
      {children}
    </section>
  );
}
