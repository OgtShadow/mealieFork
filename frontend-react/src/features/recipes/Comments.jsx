import { Button, Stack, Text, Textarea, Title } from "@mantine/core";
import { useState } from "react";
import { useChangeComments, useComments } from "../../api/history.js";
import { useUser } from "../../api/user.js";
import { formatDate, t } from "../../i18n/i18n.js";
import { SafeMarkdown } from "../../shared/SafeMarkdown.jsx";
import classes from "../../shared/Settings.module.css";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { PageState } from "../../ui/PageState.jsx";
import { RowMenu } from "../../ui/RowMenu.jsx";

export function Comments({ recipe }) {
  const user = useUser();
  const [text, setText] = useState("");
  const [removed, setRemoved] = useState(null);
  const { save, remove } = useChangeComments(recipe.slug);
  const submit = (event) => {
    event.preventDefault();
    if (text.trim()) save.mutate({ recipeId: recipe.id, text: text.trim() }, { onSuccess: () => setText("") });
  };
  return (
    <Stack component="section" gap="md" maw="var(--width-text)" mt="xl">
      <Title order={2}>{t("recipe.comments")}</Title>
      <PageState query={useComments(recipe.slug)} skeleton={<div />}>
        {comments => comments.length === 0 ? null : (
          <ul className={classes.rows}>
            {comments.map(comment => (
              <li key={comment.id}>
                <div className={classes.row}>
                  <Text c="dimmed" size="sm">{comment.user.fullName || comment.user.username}, {formatDate(comment.createdAt)}</Text>
                  {comment.userId === user.id || user.admin ? <RowMenu name={t("home.comments.one")} actions={[]} onRemove={() => setRemoved(comment.id)} /> : null}
                </div>
                <SafeMarkdown>{comment.text}</SafeMarkdown>
              </li>
            ))}
          </ul>
        )}
      </PageState>
      <form onSubmit={submit}>
        <Stack gap="sm" align="flex-start">
          <Textarea w="100%" label={t("home.comments.label")} value={text} onChange={event => setText(event.currentTarget.value)} autosize minRows={2} />
          {save.isError ? <ErrorText>{t("home.recipe.save-failed")}</ErrorText> : null}
          <Button type="submit" variant="outline" disabled={!text.trim()} loading={save.isPending}>{t("home.comments.add")}</Button>
        </Stack>
      </form>
      <ConfirmDialog
        opened={!!removed}
        title={t("home.comments.delete")}
        text={t("home.comments.delete-text")}
        action={t("general.delete")}
        loading={remove.isPending}
        error={remove.isError ? t("home.crud.delete-failed") : null}
        onConfirm={() => remove.mutate(removed, { onSuccess: () => setRemoved(null) })}
        onClose={() => setRemoved(null)}
      />
    </Stack>
  );
}
