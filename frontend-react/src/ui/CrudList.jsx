import { Button, Group, Modal, Stack, Text, TextInput, UnstyledButton } from "@mantine/core";
import { mdiMagnify, mdiPlus } from "@mdi/js";
import { useState } from "react";
import { Link } from "react-router";
import { t } from "../i18n/i18n.js";
import { matches } from "../lib/shoppingItems.js";
import { ConfirmDialog } from "./ConfirmDialog.jsx";
import classes from "./CrudList.module.css";
import { FieldsForm } from "./FieldsForm.jsx";
import { Icon } from "./Icon.jsx";
import { PageState } from "./PageState.jsx";
import { RowMenu } from "./RowMenu.jsx";

const SHOWN = 50;
const same = value => value;

/**
 * A list where people add, change and delete items. `resource` has the hooks from api/resource.js.
 * `fields` are the fields of ui/FieldsForm.jsx, or a function of the item. `toForm` and `toItem` turn an item into the
 * values of the form and back. `blank` has the values of a new item. `menu(item)` adds actions: [text, function].
 * `linkTo(item)` gives the address that the name opens, and then only the menu edits the item.
 * `texts.refused` says why the server can refuse an item.
 */
export function CrudList({ resource, fields, blank = {}, nameOf = item => item.name, meta, color, toForm = same, toItem = same, menu, linkTo, canEdit = true, canChange = () => true, canRemove = () => true, texts, extra }) {
  const query = resource.useAll();
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(SHOWN);
  const [edited, setEdited] = useState(null);
  const [removed, setRemoved] = useState(null);
  const remove = resource.useRemove();

  return (
    <Stack gap="md">
      {canEdit ? (
        <Group gap="sm">
          <Button leftSection={<Icon path={mdiPlus} />} onClick={() => setEdited(blank)}>{texts.add}</Button>
          {extra}
        </Group>
      ) : null}
      <PageState query={query}>
        {(items) => {
          if (items.length === 0) return <Text c="dimmed">{texts.empty}</Text>;
          const found = search.trim() ? items.filter(item => matches(`${nameOf(item)} ${item.pluralName ?? ""}`, search)) : items;
          return (
            <>
              {items.length > 10 ? (
                <TextInput type="search" label={t("search.search")} value={search} onChange={event => setSearch(event.currentTarget.value)} leftSection={<Icon path={mdiMagnify} />} />
              ) : null}
              {items.length > 10 ? <Text c="dimmed" role="status">{t("home.crud.count", found.length)}</Text> : null}
              <ul className={classes.list}>
                {found.slice(0, limit).map((item) => {
                  const editable = canEdit && canChange(item);
                  const actions = [editable && [t("general.edit"), () => setEdited(item)], ...(menu?.(item) ?? [])].filter(Boolean);
                  return (
                    <li key={item.id} className={classes.row}>
                      {/* The color is chosen by the user, so it is data, not a token */}
                      {color?.(item) ? <span className={classes.dot} style={{ backgroundColor: color(item) }} /> : null}
                      <Label item={item} name={nameOf(item)} meta={meta?.(item)} to={linkTo?.(item)} onClick={editable ? () => setEdited(item) : null} />
                      {actions.length > 0 ? <RowMenu name={nameOf(item)} actions={actions} onRemove={editable && canRemove(item) ? () => setRemoved(item) : null} /> : null}
                    </li>
                  );
                })}
              </ul>
              {found.length > limit ? <Button variant="outline" onClick={() => setLimit(limit + SHOWN)}>{t("home.recipes.more")}</Button> : null}
            </>
          );
        }}
      </PageState>
      <Modal opened={!!edited} onClose={() => setEdited(null)} title={edited?.id ? texts.edit : texts.add} closeButtonProps={{ "aria-label": t("general.close") }}>
        {edited ? <ItemForm resource={resource} item={edited} fields={fields} toForm={toForm} toItem={toItem} refused={texts.refused} onSaved={() => setEdited(null)} /> : null}
      </Modal>
      <ConfirmDialog
        opened={!!removed}
        title={t("home.crud.delete-title", { name: removed ? nameOf(removed) : "" })}
        text={texts.delete}
        action={t("general.delete")}
        loading={remove.isPending}
        error={remove.isError ? t("home.crud.delete-failed") : null}
        onConfirm={() => remove.mutate([removed.id], { onSuccess: () => setRemoved(null) })}
        onClose={() => {
          remove.reset();
          setRemoved(null);
        }}
      />
    </Stack>
  );
}

function Label({ name, meta, to, onClick }) {
  const content = (
    <>
      <span className={classes.name}>{name}</span>
      {meta ? <span className={classes.meta}>{meta}</span> : null}
    </>
  );
  if (to) return <UnstyledButton component={Link} to={to} className={classes.label}>{content}</UnstyledButton>;
  return onClick ? <UnstyledButton className={classes.label} onClick={onClick}>{content}</UnstyledButton> : <div className={classes.label}>{content}</div>;
}

function ItemForm({ resource, item, fields, toForm, toItem, refused = t("home.crud.refused"), onSaved }) {
  const save = resource.useSave();
  return (
    <FieldsForm
      fields={typeof fields === "function" ? values => fields(values, item) : fields}
      initial={toForm(item)}
      save={{ ...save, mutate: (values, options) => save.mutate(toItem(values, item), options) }}
      error={error => (error.response?.status === 403 ? t("home.no-access-text") : [400, 409].includes(error.response?.status) ? refused : null)}
      onSaved={onSaved}
    />
  );
}
