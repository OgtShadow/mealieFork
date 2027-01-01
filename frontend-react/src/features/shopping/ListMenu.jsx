import { Button, Menu, Modal, Stack, TextInput } from "@mantine/core";
import { mdiChevronDown } from "@mdi/js";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { listPath } from "../../api/paths.js";
import { useCategories } from "../../api/shoppingCategories.js";
import { useCreateList, useDeleteList, useShoppingLists, useUpdateList } from "../../api/shopping.js";
import { t } from "../../i18n/i18n.js";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { Icon } from "../../ui/Icon.jsx";
import { CopyDialog } from "./CopyDialog.jsx";
import { OrderDialog } from "./OrderDialog.jsx";
import { OwnerDialog } from "./OwnerDialog.jsx";
import { StartCategories } from "./StartCategories.jsx";

const ORDER_DIALOGS = { "labels": "labels", "items": "items", "order-categories": "categories" };

/** Switches between the lists and changes them. */
export function ListMenu({ list }) {
  const { data: lists = [] } = useShoppingLists();
  const [dialog, setDialog] = useState(null);
  const navigate = useNavigate();
  const remove = useDeleteList();
  const { categories, isOwn, isEmpty } = useCategories(list);
  // The order of the labels changes nothing for someone with own categories
  const canOrderLabels = !isOwn && list.labelSettings.length > 1;
  const close = () => setDialog(null);
  const waiting = list.listItems.filter(item => !item.checked).length;

  return (
    <>
      <Menu position="bottom-end" width={240}>
        <Menu.Target>
          <Button variant="default" rightSection={<Icon path={mdiChevronDown} />}>{t("home.shopping.lists")}</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.RadioGroup value={list.id} onChange={id => navigate(listPath(id))}>
            {lists.map(({ id, name }) => <Menu.RadioItem key={id} value={id} closeMenuOnClick>{name || t("shopping-list.shopping-list")}</Menu.RadioItem>)}
          </Menu.RadioGroup>
          <Menu.Divider />
          {waiting > 1 ? <Menu.Item onClick={() => setDialog("items")}>{t("home.shopping.order-items")}</Menu.Item> : null}
          {categories.length > 1 ? <Menu.Item onClick={() => setDialog("order-categories")}>{t("home.shopping.order-categories")}</Menu.Item> : null}
          {canOrderLabels ? <Menu.Item onClick={() => setDialog("labels")}>{t("shopping-list.reorder-labels")}</Menu.Item> : null}
          {waiting > 0 ? <Menu.Item onClick={() => setDialog("copy")}>{t("home.shopping.copy")}</Menu.Item> : null}
          {isEmpty ? <Menu.Item onClick={() => setDialog("categories")}>{t("home.shopping.own-categories")}</Menu.Item> : null}
          {isOwn ? <Menu.Item component={Link} to="/user/shopping-categories">{t("home.shopping.edit-categories")}</Menu.Item> : null}
          {isOwn ? <Menu.Item component={Link} to="/user/shopping-products">{t("home.shopping.product-categories")}</Menu.Item> : null}
          {waiting > 0 || canOrderLabels || isOwn || isEmpty ? <Menu.Divider /> : null}
          <Menu.Item onClick={() => setDialog("new")}>{t("shopping-list.new-list")}</Menu.Item>
          <Menu.Item onClick={() => setDialog("rename")}>{t("home.shopping.rename")}</Menu.Item>
          <Menu.Item onClick={() => setDialog("owner")}>{t("home.shopping.change-owner")}</Menu.Item>
          <Menu.Item color="danger" onClick={() => setDialog("delete")}>{t("home.shopping.delete-list")}</Menu.Item>
        </Menu.Dropdown>
      </Menu>
      <Modal
        opened={dialog === "new" || dialog === "rename"}
        onClose={close}
        title={t(dialog === "rename" ? "home.shopping.rename" : "shopping-list.new-list")}
        closeButtonProps={{ "aria-label": t("general.close") }}
      >
        <ListNameForm list={dialog === "rename" ? list : null} onDone={close} />
      </Modal>
      <OrderDialog list={list} what={ORDER_DIALOGS[dialog]} onClose={close} />
      <CopyDialog list={list} opened={dialog === "copy"} onClose={close} />
      <StartCategories opened={dialog === "categories"} onClose={close} />
      <OwnerDialog list={list} opened={dialog === "owner"} onClose={close} />
      <ConfirmDialog
        opened={dialog === "delete"}
        title={t("home.shopping.delete-list")}
        text={t("home.shopping.delete-list-text", { name: list.name || t("shopping-list.shopping-list") })}
        action={t("home.shopping.delete-list")}
        loading={remove.isPending}
        error={remove.isError ? t("home.shopping.needs-connection") : null}
        onConfirm={() => remove.mutate(list.id, { onSuccess: () => navigate("/shopping-lists", { replace: true }) })}
        onClose={close}
      />
    </>
  );
}

/** Creates a list, or renames the given one. */
export function ListNameForm({ list, onDone }) {
  const [name, setName] = useState(list?.name ?? "");
  const navigate = useNavigate();
  const create = useCreateList();
  const rename = useUpdateList();
  const save = list ? rename : create;

  const submit = (event) => {
    event.preventDefault();
    const text = name.trim();
    if (!text) return;
    if (list) rename.mutate({ id: list.id, changes: { name: text } }, { onSuccess: onDone });
    else create.mutate(text, { onSuccess: ({ id }) => { onDone?.(); navigate(listPath(id)); } });
  };

  return (
    <form onSubmit={submit}>
      <Stack gap="md" align="flex-start">
        <TextInput label={t("home.shopping.list-name")} value={name} onChange={event => setName(event.currentTarget.value)} w="100%" data-autofocus />
        {save.isError ? <ErrorText>{t("home.shopping.needs-connection")}</ErrorText> : null}
        <Button type="submit" loading={save.isPending}>{t(list ? "general.save" : "shopping-list.create-shopping-list")}</Button>
      </Stack>
    </form>
  );
}
