import { ActionIcon, Button, Menu, Modal, Stack, Text, TextInput } from "@mantine/core";
import { mdiDotsVertical } from "@mdi/js";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { editRecipePath, recipePath } from "../../api/paths.js";
import { recipeActions } from "../../api/resource.js";
import { useDownload, useRunAction } from "../../api/settings.js";
import { useDeleteRecipe, useDuplicateRecipe, useRecipeRights } from "../../api/recipeEdit.js";
import { useSource } from "../../api/source.js";
import { t } from "../../i18n/i18n.js";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { Icon } from "../../ui/Icon.jsx";
import { CookedForm } from "./CookedForm.jsx";
import { Timeline } from "./Timeline.jsx";

export function RecipeMenu({ recipe, scale }) {
  const { groupSlug } = useSource();
  const { canEdit, canDelete, owner } = useRecipeRights(recipe);
  const navigate = useNavigate();
  const [dialog, setDialog] = useState(null);
  const remove = useDeleteRecipe();
  const close = () => setDialog(null);
  const pdf = useDownload();
  const { data: actions = [] } = recipeActions.useAll();
  const action = useRunAction({ recipe, scale });
  const failed = pdf.isError ? "home.recipe.pdf-failed" : action.isError ? "home.recipe.action-failed" : null;
  const state = pdf.isPending ? "home.recipe.pdf-wait" : action.isSuccess && action.variables.actionType === "post" ? "home.recipe.action-done" : null;

  return (
    <>
      <Menu position="bottom-end" width={240}>
        <Menu.Target>
          <ActionIcon aria-label={t("home.plan.actions", { name: recipe.name })}><Icon path={mdiDotsVertical} /></ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item onClick={() => setDialog("cooked")}>{t("home.history.add")}</Menu.Item>
          <Menu.Item onClick={() => setDialog("history")}>{t("home.history.title")}</Menu.Item>
          <Menu.Divider />
          {canEdit ? <Menu.Item component={Link} to={editRecipePath(groupSlug, recipe.slug)}>{t("general.edit")}</Menu.Item> : null}
          <Menu.Item onClick={() => setDialog("copy")}>{t("general.duplicate")}</Menu.Item>
          <Menu.Item onClick={() => pdf.mutate({ url: `/api/recipes/${recipe.slug}/pdf`, name: `${recipe.slug}.pdf` })}>{t("home.recipe.pdf")}</Menu.Item>
          <Menu.Item onClick={() => window.print()}>{t("general.print")}</Menu.Item>
          {actions.map(item => <Menu.Item key={item.id} onClick={() => action.mutate(item)}>{item.title}</Menu.Item>)}
          {canDelete ? <Menu.Item color="danger" onClick={() => setDialog("delete")}>{t("home.edit.delete")}</Menu.Item> : null}
        </Menu.Dropdown>
      </Menu>
      <Text role="status">{state ? t(state) : null}</Text>
      {failed ? <ErrorText>{t(failed)}</ErrorText> : null}
      <Modal opened={dialog === "cooked"} onClose={close} title={t("home.history.add")} closeButtonProps={{ "aria-label": t("general.close") }}>
        <CookedForm recipe={recipe} onSaved={close} />
      </Modal>
      <Modal opened={dialog === "history"} onClose={close} title={t("home.history.title")} closeButtonProps={{ "aria-label": t("general.close") }}>
        <Timeline recipeId={recipe.id} />
      </Modal>
      <Modal opened={dialog === "copy"} onClose={close} title={t("home.edit.copy")} closeButtonProps={{ "aria-label": t("general.close") }}>
        <CopyForm recipe={recipe} onCopied={({ slug }) => navigate(recipePath(groupSlug, slug))} />
      </Modal>
      <ConfirmDialog
        opened={dialog === "delete"}
        title={t("home.edit.delete")}
        text={t(owner ? "home.edit.delete-text" : "home.edit.delete-other-text", { name: recipe.name })}
        action={t("home.edit.delete")}
        loading={remove.isPending}
        error={remove.isError ? t("home.edit.delete-failed") : null}
        onConfirm={() => remove.mutate(recipe.slug, { onSuccess: () => navigate(`/g/${groupSlug}`, { replace: true }) })}
        onClose={close}
      />
    </>
  );
}

function CopyForm({ recipe, onCopied }) {
  const [name, setName] = useState(() => t("home.edit.copy-name", { name: recipe.name }));
  const copy = useDuplicateRecipe();
  const submit = (event) => {
    event.preventDefault();
    if (name.trim()) copy.mutate({ slug: recipe.slug, name: name.trim() }, { onSuccess: onCopied });
  };
  return (
    <form onSubmit={submit}>
      <Stack gap="md">
        <TextInput label={t("recipe.recipe-name")} value={name} onChange={event => setName(event.currentTarget.value)} error={name.trim() ? null : t("home.edit.name-missing")} data-autofocus />
        {copy.isError ? <ErrorText>{t("home.recipe.save-failed")}</ErrorText> : null}
        <Button type="submit" loading={copy.isPending}>{t("home.edit.copy")}</Button>
      </Stack>
    </form>
  );
}
