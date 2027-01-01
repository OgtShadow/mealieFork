import { Anchor, Button, Modal, Select, Stack, Text } from "@mantine/core";
import { useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import { recipesPath } from "../../api/paths.js";
import * as resources from "../../api/resource.js";
import { useSeed } from "../../api/settings.js";
import { useUser } from "../../api/user.js";
import { locale, t } from "../../i18n/i18n.js";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";
import { CrudList } from "../../ui/CrudList.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { DataNav } from "./DataNav.jsx";
import { KINDS } from "./dataKinds.js";
import { SettingsLayout } from "../../shared/SettingsLayout.jsx";
import classes from "../../shared/Settings.module.css";

/** Foods, units, tags and other lists that recipes use. */
export function DataPage() {
  const { kind = "foods" } = useParams();
  if (!KINDS[kind]) return <Navigate to="/group/data/foods" replace />;
  return <Data key={kind} kind={kind} />;
}

function Data({ kind }) {
  const user = useUser();
  const { resource: name, fields, text, color, filter, merge, unused, seed, meta, blank, nameOf, toForm, toItem } = KINDS[kind];
  const resource = resources[name];
  const { data: labels = [] } = resources.labels.useAll();
  const { data: items = [] } = resource.useAll();
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);
  const slug = user.householdSlug;
  return (
    <SettingsLayout title={t("home.settings.data")}>
      <DataNav kind={kind} />
      {text ? <Text>{t(text)}</Text> : null}
      {user.canOrganize ? null : <Text c="dimmed">{t("home.data.read-only")}</Text>}
      <CrudList
        resource={resource}
        fields={fields(labels)}
        canEdit={user.canOrganize}
        color={color}
        meta={item => meta?.(item, slug)}
        blank={blank}
        nameOf={nameOf}
        toForm={item => (toForm ? toForm(item, slug) : item)}
        toItem={(values, item) => (toItem ? toItem(values, slug, item) : values)}
        menu={item => (merge && user.canOrganize ? [[t("home.data.merge"), () => setDialog({ type: "merge", item })]] : [])}
        texts={{ add: t(`home.data.${kind}-add`), edit: t("home.data.edit"), empty: t("home.data.empty"), delete: t(filter ? "home.data.delete-used-text" : "home.data.delete-text") }}
        extra={(
          <>
            {unused ? <Button variant="outline" onClick={() => setDialog({ type: "unused" })}>{t("home.data.delete-unused")}</Button> : null}
            {seed && items.length === 0 ? <SeedButton kind={kind} /> : null}
          </>
        )}
      />
      <Modal opened={dialog?.type === "merge"} onClose={close} title={t("home.data.merge")} closeButtonProps={{ "aria-label": t("general.close") }}>
        {dialog?.item ? <MergeForm resource={resource} item={dialog.item} items={items} onMerged={close} /> : null}
      </Modal>
      {unused ? <UnusedDialog resource={resource} opened={dialog?.type === "unused"} onClose={close} /> : null}
      {filter ? <p><Anchor className={classes.link} component={Link} to={recipesPath(user.groupSlug, {})}>{t("home.data.all-recipes")}</Anchor></p> : null}
    </SettingsLayout>
  );
}

function MergeForm({ resource, item, items, onMerged }) {
  const [target, setTarget] = useState(null);
  const merge = resource.useMerge();
  const submit = (event) => {
    event.preventDefault();
    merge.mutate({ fromId: item.id, toId: target }, { onSuccess: onMerged });
  };
  return (
    <form onSubmit={submit}>
      <Stack gap="md">
        <Text>{t("home.data.merge-text", { name: item.name })}</Text>
        <Select
          label={t("home.data.merge-into")}
          data={items.filter(({ id }) => id !== item.id).map(({ id, name }) => ({ value: id, label: name }))}
          value={target}
          onChange={setTarget}
          searchable
          limit={50}
          data-autofocus
        />
        {merge.isError ? <ErrorText>{t("home.recipe.save-failed")}</ErrorText> : null}
        <Button type="submit" color="danger" disabled={!target} loading={merge.isPending}>{t("home.data.merge-action")}</Button>
      </Stack>
    </form>
  );
}

const PREVIEW = 10;

function UnusedDialog({ resource, opened, onClose }) {
  const { data, isError } = resource.useUnused(opened);
  const remove = resource.useRemove();
  const items = data ?? [];
  if (opened && (isError || data?.length === 0)) {
    return <Modal opened onClose={onClose} title={t("home.data.delete-unused")} closeButtonProps={{ "aria-label": t("general.close") }}><Text>{t(isError ? "home.error-title" : "home.data.no-unused")}</Text></Modal>;
  }
  return (
    <ConfirmDialog
      opened={opened && items.length > 0}
      title={t("home.data.delete-unused")}
      text={`${t("home.data.unused-text", items.length)} ${items.slice(0, PREVIEW).map(({ name }) => name).join(", ")}${items.length > PREVIEW ? "…" : ""}`}
      action={t("home.data.delete-unused")}
      loading={remove.isPending}
      error={remove.isError ? t("home.crud.delete-failed") : null}
      onConfirm={() => remove.mutate(items.map(({ id }) => id), { onSuccess: onClose })}
      onClose={onClose}
    />
  );
}

function SeedButton({ kind }) {
  const seed = useSeed();
  return (
    <>
      <Button variant="outline" loading={seed.isPending} onClick={() => seed.mutate({ kind, locale })}>{t("home.data.seed")}</Button>
      {seed.isError ? <ErrorText>{t("home.recipe.save-failed")}</ErrorText> : null}
    </>
  );
}
