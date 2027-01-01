import { Button, Checkbox, Group, Modal, Text, TextInput } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { useState } from "react";
import { useMembers } from "../../api/household.js";
import { useFilterOptions, useRecipes } from "../../api/recipes.js";
import { useBulk, useChange, useExports, usePurgeExports, useTokenDownload } from "../../api/settings.js";
import { api, unwrap } from "../../api/client.js";
import { formatDate, t } from "../../i18n/i18n.js";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { FieldsForm } from "../../ui/FieldsForm.jsx";
import { PageState } from "../../ui/PageState.jsx";
import { DataNav } from "./DataNav.jsx";
import { Section, SettingsLayout } from "../../shared/SettingsLayout.jsx";
import classes from "../../shared/Settings.module.css";

/** Changes many recipes at once. */
export function ManyRecipesPage() {
  const [search, setSearch] = useState("");
  const [phrase] = useDebouncedValue(search.trim(), 300);
  const [chosen, setChosen] = useState(() => new Map());
  const [dialog, setDialog] = useState(null);
  const recipes = useRecipes(phrase ? { search: phrase } : { orderBy: "name", orderDirection: "asc" });
  const bulk = useBulk();
  const close = () => setDialog(null);
  const done = () => {
    setChosen(new Map());
    close();
  };
  const toggle = recipe => setChosen((current) => {
    const next = new Map(current);
    if (!next.delete(recipe.id)) next.set(recipe.id, recipe);
    return next;
  });
  const slugs = [...chosen.values()].map(({ slug }) => slug);

  return (
    <SettingsLayout title={t("home.settings.many-recipes")} text={t("home.many.text")}>
      <DataNav kind="recipes" />
      <TextInput type="search" label={t("home.recipes.search")} value={search} onChange={event => setSearch(event.currentTarget.value)} />
      <Text role="status">{t("home.many.chosen", chosen.size)}</Text>
      {bulk.isError ? <ErrorText>{t(bulk.error.response?.status === 403 ? "home.many.not-allowed" : "home.recipe.save-failed")}</ErrorText> : null}
      {chosen.size > 0 ? (
        <Group gap="sm">
          {["tag", "categorize", "settings", "owner"].map(name => <Button key={name} variant="outline" onClick={() => setDialog(name)}>{t(`home.many.${name}`)}</Button>)}
          <Button variant="outline" loading={bulk.isPending} onClick={() => bulk.mutate({ action: "bulkExport", recipes: slugs, exportType: "json" }, { onSuccess: done })}>{t("home.many.export")}</Button>
          <Button variant="outline" color="danger" onClick={() => setDialog("delete")}>{t("general.delete")}</Button>
          <Button variant="subtle" onClick={() => setChosen(new Map())}>{t("home.many.clear")}</Button>
        </Group>
      ) : null}
      <PageState query={recipes}>
        {({ pages }) => {
          const shown = pages.flatMap(page => page.items);
          return (
            <>
              {shown.length > 0
                ? <Button variant="subtle" onClick={() => setChosen(current => new Map([...current, ...shown.map(recipe => [recipe.id, recipe])]))}>{t("home.many.choose-shown", shown.length)}</Button>
                : <Text c="dimmed">{t("home.plan.no-recipes")}</Text>}
              <ul className={classes.rows}>
                {shown.map(recipe => <li key={recipe.id}><Checkbox label={recipe.name} checked={chosen.has(recipe.id)} onChange={() => toggle(recipe)} /></li>)}
              </ul>
              {recipes.hasNextPage ? <Button variant="outline" loading={recipes.isFetchingNextPage} onClick={() => recipes.fetchNextPage()}>{t("home.recipes.more")}</Button> : null}
            </>
          );
        }}
      </PageState>
      <Exports />
      <Modal opened={!!dialog && dialog !== "delete"} onClose={close} title={dialog ? t(`home.many.${dialog}`) : ""} closeButtonProps={{ "aria-label": t("general.close") }}>
        {dialog === "tag" ? <NamesForm kind="tags" bulk={bulk} action="bulkTag" recipes={slugs} onSaved={done} /> : null}
        {dialog === "categorize" ? <NamesForm kind="categories" bulk={bulk} action="bulkCategorize" recipes={slugs} onSaved={done} /> : null}
        {dialog === "settings" ? <SettingsForm bulk={bulk} recipes={slugs} onSaved={done} /> : null}
        {dialog === "owner" ? <OwnerForm recipes={[...chosen.values()]} onSaved={done} /> : null}
      </Modal>
      <ConfirmDialog
        opened={dialog === "delete"}
        title={t("home.many.delete-title")}
        text={t("home.many.delete-text", chosen.size)}
        action={t("general.delete")}
        loading={bulk.isPending}
        error={bulk.isError ? t("home.crud.delete-failed") : null}
        onConfirm={() => bulk.mutate({ action: "bulkDelete", recipes: slugs }, { onSuccess: done })}
        onClose={close}
      />
    </SettingsLayout>
  );
}

function NamesForm({ kind, action, bulk, recipes, onSaved }) {
  const { data = [] } = useFilterOptions(kind);
  return (
    <FieldsForm
      initial={{ ids: [] }}
      fields={[{ name: "ids", type: "multi", required: true, label: t(kind === "tags" ? "tag.tags" : "category.categories"), hint: t("home.many.adds"), options: data.map(({ id, name }) => ({ value: id, label: name })) }]}
      save={{ ...bulk, mutate: ({ ids }, options) => bulk.mutate({ action, recipes, [kind]: data.filter(({ id }) => ids.includes(id)) }, options) }}
      onSaved={onSaved}
    />
  );
}

const SETTINGS = [["public", "home.edit.public"], ["showNutrition", "recipe.show-nutrition-values"], ["showAssets", "home.edit.show-assets"], ["disableComments", "recipe.disable-comments"], ["locked", "home.edit.locked"]];

const SettingsForm = ({ bulk, recipes, onSaved }) => (
  <FieldsForm
    initial={{}}
    fields={SETTINGS.map(([name, label]) => ({ name, type: "switch", label: t(label) }))}
    save={{ ...bulk, mutate: (settings, options) => bulk.mutate({ action: "bulkSetSettings", recipes, settings: { landscapeView: false, ...settings } }, options) }}
    submit={t("home.many.set-all")}
    onSaved={onSaved}
  />
);

function OwnerForm({ recipes, onSaved }) {
  const { data = [] } = useMembers();
  const save = useChange(({ userId }) => unwrap(api.recipes.patchMany(recipes.map(recipe => ({ ...recipe, userId })))), "recipes");
  return (
    <FieldsForm
      initial={{ userId: null }}
      fields={[{ name: "userId", type: "select", required: true, label: t("general.owner"), options: data.map(({ id, fullName, username }) => ({ value: id, label: fullName || username })) }]}
      save={save}
      onSaved={onSaved}
    />
  );
}

function Exports() {
  const { data = [] } = useExports();
  const get = useTokenDownload();
  const purge = usePurgeExports();
  if (data.length === 0) return null;
  return (
    <Section title={t("home.many.exports")}>
      {get.isError || purge.isError ? <ErrorText>{t("home.shopping.needs-connection")}</ErrorText> : null}
      <ul className={classes.rows}>
        {data.map(({ id, name, size, expires }) => (
          <li key={id} className={classes.row}>
            <span>{name}, {size}, {t("home.share.until", { date: formatDate(expires) })}</span>
            <Button variant="outline" onClick={() => get.mutate(`/api/recipes/bulk-actions/export/${id}/download`)}>{t("general.download")}</Button>
          </li>
        ))}
      </ul>
      <Button variant="subtle" color="danger" loading={purge.isPending} onClick={() => purge.mutate()}>{t("home.many.purge")}</Button>
    </Section>
  );
}
