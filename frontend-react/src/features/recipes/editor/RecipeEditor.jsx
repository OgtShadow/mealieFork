import { Button, Group, Stack } from "@mantine/core";
import { useCallback, useEffect, useRef, useState } from "react";
import { useBlocker, useNavigate, useSearchParams } from "react-router";
import { recipePath } from "../../../api/paths.js";
import { useRecipeRights, useSaveRecipe } from "../../../api/recipeEdit.js";
import { useSource } from "../../../api/source.js";
import { locale, t } from "../../../i18n/i18n.js";
import { checkDraft, toDraft } from "../../../lib/recipeDraft.js";
import { ConfirmDialog } from "../../../ui/ConfirmDialog.jsx";
import { ErrorText } from "../../../ui/ErrorText.jsx";
import { Message } from "../../../ui/PageState.jsx";
import { PageTitle } from "../../../ui/PageTitle.jsx";
import { BasicFields } from "./BasicFields.jsx";
import classes from "./Editor.module.css";
import { ImageField } from "./ImageField.jsx";
import { IngredientFields } from "./IngredientFields.jsx";
import { MoreFields } from "./MoreFields.jsx";
import { StepFields } from "./StepFields.jsx";

const REFUSED = { 400: "home.edit.refused", 403: "home.edit.not-allowed" };

export function RecipeEditor({ recipe }) {
  const { canEdit, isLoading } = useRecipeRights(recipe);
  if (isLoading) return null;
  if (!canEdit) return <Message title={t("home.edit.not-allowed")} />;
  return <EditorForm recipe={recipe} />;
}

function EditorForm({ recipe }) {
  const { groupSlug } = useSource();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [initial] = useState(() => toDraft(recipe, locale));
  const [draft, setDraft] = useState(initial);
  const [checked, setChecked] = useState(false);
  const formRef = useRef(null);
  const savedRef = useRef(false);
  const save = useSaveRecipe(recipe, ({ slug }) => {
    savedRef.current = true;
    navigate(recipePath(groupSlug, slug), { replace: true });
  });
  const errors = checked ? checkDraft(draft) : {};
  const dirty = draft !== initial;
  const blocker = useBlocker(() => dirty && !savedRef.current);

  /** Changes some fields: an object, or a function of the current form */
  const change = useCallback(changes => setDraft(current => ({ ...current, ...(typeof changes === "function" ? changes(current) : changes) })), []);

  useEffect(() => {
    if (!dirty) return;
    const warn = event => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const submit = (event) => {
    event.preventDefault();
    setChecked(true);
    if (Object.keys(checkDraft(draft)).length > 0) {
      // The wrong field can be far from the button
      requestAnimationFrame(() => formRef.current?.querySelector("[aria-invalid=true]")?.focus());
      return;
    }
    save.mutate(draft);
  };

  return (
    <form ref={formRef} onSubmit={submit} noValidate className={classes.editor}>
      <PageTitle>{t("home.edit.title", { name: recipe.name })}</PageTitle>
      <ImageField recipe={recipe} />
      <BasicFields draft={draft} errors={errors} onChange={change} />
      <IngredientFields items={draft.ingredients} errors={errors} onChange={change} parseNow={params.get("parse") === "true"} />
      <StepFields steps={draft.steps} ingredients={draft.ingredients} errors={errors} onChange={change} />
      <MoreFields recipe={recipe} draft={draft} onChange={change} />
      <Stack gap="xs" className={classes.actions}>
        {save.isError ? <ErrorText>{t(REFUSED[save.error.response?.status] ?? "home.recipe.save-failed")}</ErrorText> : null}
        {Object.keys(errors).length > 0 ? <ErrorText>{t("home.edit.check-fields")}</ErrorText> : null}
        <Group justify="flex-end" gap="sm">
          <Button variant="default" onClick={() => navigate(recipePath(groupSlug, recipe.slug), { replace: true })}>{t("general.cancel")}</Button>
          <Button type="submit" loading={save.isPending}>{t("general.save")}</Button>
        </Group>
      </Stack>
      <ConfirmDialog
        opened={blocker.state === "blocked"}
        title={t("home.edit.leave")}
        text={t("home.edit.leave-text")}
        action={t("home.edit.leave-action")}
        onConfirm={() => blocker.proceed()}
        onClose={() => blocker.reset()}
      />
    </form>
  );
}
