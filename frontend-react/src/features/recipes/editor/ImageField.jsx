import { Button, FileButton, Group, Stack, TextInput } from "@mantine/core";
import { useState } from "react";
import { useSaveImage } from "../../../api/recipeEdit.js";
import { t } from "../../../i18n/i18n.js";
import { isWebAddress } from "../../../lib/webAddress.js";
import { RecipeImage } from "../../../shared/RecipeCard.jsx";
import { ConfirmDialog } from "../../../ui/ConfirmDialog.jsx";
import { ErrorText } from "../../../ui/ErrorText.jsx";
import classes from "./Editor.module.css";

/** The photo is saved at once, not with the rest of the form. */
export function ImageField({ recipe }) {
  const [url, setUrl] = useState("");
  const [deleting, setDeleting] = useState(false);
  const save = useSaveImage(recipe.slug);
  return (
    <Stack gap="sm" align="flex-start" component="section" aria-label={t("recipe.recipe-image")}>
      <div className={classes.image}><RecipeImage recipe={recipe} /></div>
      <Group gap="sm">
        <FileButton accept="image/*" onChange={file => file && save.mutate({ file })}>
          {props => <Button {...props} variant="outline" loading={save.isPending}>{t(recipe.image ? "home.edit.change-image" : "home.edit.add-image")}</Button>}
        </FileButton>
        {recipe.image ? <Button variant="subtle" color="danger" onClick={() => setDeleting(true)}>{t("home.edit.delete-image")}</Button> : null}
      </Group>
      <Group gap="sm" align="flex-end" w="100%">
        <TextInput
          label={t("home.edit.image-url")}
          type="url"
          value={url}
          onChange={event => setUrl(event.currentTarget.value)}
          // Enter must not save the whole form
          onKeyDown={event => event.key === "Enter" && event.preventDefault()}
          flex="1 1 12rem"
        />
        <Button variant="outline" disabled={!isWebAddress(url) || save.isPending} onClick={() => save.mutate({ url: url.trim() }, { onSuccess: () => setUrl("") })}>{t("home.edit.download-image")}</Button>
      </Group>
      {save.isError ? <ErrorText>{t("home.edit.image-failed")}</ErrorText> : null}
      <ConfirmDialog
        opened={deleting}
        title={t("home.edit.delete-image")}
        text={t("home.edit.delete-image-text")}
        action={t("home.edit.delete-image")}
        loading={save.isPending}
        onConfirm={() => save.mutate({}, { onSettled: () => setDeleting(false) })}
        onClose={() => setDeleting(false)}
      />
    </Stack>
  );
}
