import { ActionIcon, Button, Menu, Modal, Stack, TextInput } from "@mantine/core";
import { mdiDotsVertical } from "@mdi/js";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { editRecipePath, recipePath } from "../../api/paths.js";
import { useDeleteRecipe, useDuplicateRecipe, useRecipeRights } from "../../api/recipeEdit.js";
import { useSource } from "../../api/source.js";
import { t } from "../../i18n/i18n.js";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { Icon } from "../../ui/Icon.jsx";

export function RecipeMenu({ recipe }) {
  const { groupSlug } = useSource();
  const { canEdit, canDelete, owner } = useRecipeRights(recipe);
  const navigate = useNavigate();
  const [dialog, setDialog] = useState(null);
  const remove = useDeleteRecipe();
  const close = () => setDialog(null);

  return (
    <>
      <Menu position="bottom-end" width={240}>
        <Menu.Target>
          <ActionIcon aria-label={t("home.plan.actions", { name: recipe.name })}><Icon path={mdiDotsVertical} /></ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          {canEdit ? <Menu.Item component={Link} to={editRecipePath(groupSlug, recipe.slug)}>{t("general.edit")}</Menu.Item> : null}
          <Menu.Item onClick={() => setDialog("copy")}>{t("general.duplicate")}</Menu.Item>
          {canDelete ? <Menu.Item color="danger" onClick={() => setDialog("delete")}>{t("home.edit.delete")}</Menu.Item> : null}
        </Menu.Dropdown>
      </Menu>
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
