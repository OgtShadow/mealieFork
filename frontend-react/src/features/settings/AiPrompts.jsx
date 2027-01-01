import { Alert, Badge, Button, Group, Modal, Stack, Text, Textarea } from "@mantine/core";
import { useState } from "react";
import { useAiPrompts, useSaveAiPrompt } from "../../api/settings.js";
import { t } from "../../i18n/i18n.js";
import classes from "../../shared/Settings.module.css";
import { Section } from "../../shared/SettingsLayout.jsx";
import { FieldsForm } from "../../ui/FieldsForm.jsx";
import { PageState } from "../../ui/PageState.jsx";

const TASKS = {
  "recipes.build-recipe": "build",
  "recipes.parse-recipe-ingredients": "ingredients",
  "recipes.enrich-instructions": "steps",
  "recipes.parse-recipe-video": "video",
  "recipes.resolve-organizers": "organizers",
  "recipes.translate-recipe": "translate",
  "system.compile-source": "source",
  "system.transcribe-audio": "audio",
};
// Mealie can add a task that has no texts here yet
const nameOf = ({ name }) => (TASKS[name] ? t(`home.prompts.${TASKS[name]}`) : name);
const hintOf = ({ name }) => (TASKS[name] ? t(`home.prompts.${TASKS[name]}-hint`) : null);

const LIMIT = 20_000;
const checkLength = value => (value.trim().length > LIMIT ? "home.prompts.too-long" : null);

/** What the group tells its AI service: for all tasks at once, or for one of them. */
export function AiPrompts({ aiEnabled }) {
  const save = useSaveAiPrompt();
  return (
    <Section title={t("home.prompts.title")} text={t("home.prompts.text")}>
      {aiEnabled ? null : <Text>{t("home.prompts.ai-off")}</Text>}
      <PageState query={useAiPrompts()}>
        {({ globalInstructions, prompts }) => (
          <>
            <FieldsForm
              guard
              initial={{ content: globalInstructions }}
              save={{ ...save, mutate: ({ content }, options) => save.mutate({ name: "global", mode: "append", content }, options) }}
              submitVariant="outline"
              fields={[{ name: "content", type: "textarea", label: t("home.prompts.all"), hint: t("home.prompts.all-hint"), placeholder: t("home.prompts.example"), check: checkLength }]}
            />
            <Tasks prompts={prompts} />
          </>
        )}
      </PageState>
    </Section>
  );
}

function Tasks({ prompts }) {
  const [editedName, setEditedName] = useState(null);
  const edited = prompts.find(({ name }) => name === editedName);
  const close = () => setEditedName(null);
  return (
    <>
      <ul className={classes.rows}>
        {prompts.map(prompt => (
          <li key={prompt.name} className={classes.row}>
            <Stack gap="xs" flex="1 1 14rem" align="flex-start">
              <strong>{nameOf(prompt)}</strong>
              <Text c="dimmed">{hintOf(prompt)}</Text>
              {prompt.mode ? <Badge>{t(prompt.mode === "override" ? "home.prompts.replaced" : "home.prompts.added")}</Badge> : null}
              {prompt.defaultChanged ? <Text c="warning">{t("home.prompts.changed-short")}</Text> : null}
            </Stack>
            <Button variant="outline" aria-label={t("home.prompts.edit", { name: nameOf(prompt) })} onClick={() => setEditedName(prompt.name)}>{t("general.edit")}</Button>
          </li>
        ))}
      </ul>
      {/* A tap next to the window must not lose a long text */}
      <Modal opened={!!edited} onClose={close} closeOnClickOutside={false} size="lg" title={edited ? nameOf(edited) : ""} closeButtonProps={{ "aria-label": t("general.close") }}>
        {edited ? <PromptForm prompt={edited} onSaved={close} /> : null}
      </Modal>
    </>
  );
}

function PromptForm({ prompt, onSaved }) {
  const save = useSaveAiPrompt();
  const { name, mode, content, defaultContent } = prompt;
  return (
    <Stack gap="md">
      {prompt.isSystem ? <Alert color="warning">{t("home.prompts.system")}</Alert> : null}
      {prompt.defaultChanged ? <Alert color="warning">{t("home.prompts.changed")}</Alert> : null}
      <FieldsForm
        guard
        // A replacement starts from Mealie's own text, so people change it and do not write it again
        initial={{ mode: mode ?? "default", append: mode === "append" ? content : "", override: mode === "override" ? content : defaultContent }}
        save={{ ...save, mutate: (values, options) => save.mutate({ name, mode: values.mode, content: values[values.mode] }, options) }}
        onSaved={onSaved}
        fields={values => [
          {
            name: "mode", type: "select", required: true, label: t("home.prompts.mode"),
            options: [
              { value: "default", label: t("home.prompts.mode-default") },
              { value: "append", label: t("home.prompts.mode-append") },
              { value: "override", label: t("home.prompts.mode-override") },
            ],
          },
          values.mode === "append" && { name: "append", type: "textarea", required: true, label: t("home.prompts.append"), hint: t("home.prompts.append-hint"), check: checkLength },
          values.mode === "override" && { name: "override", type: "textarea", required: true, label: t("home.prompts.override"), hint: t("home.prompts.override-hint"), check: checkLength },
        ]}
      />
      <DefaultText text={defaultContent} />
    </Stack>
  );
}

function DefaultText({ text }) {
  const [shown, setShown] = useState(false);
  return (
    <>
      <Group><Button variant="subtle" aria-expanded={shown} onClick={() => setShown(!shown)}>{t(shown ? "home.prompts.hide" : "home.prompts.show")}</Button></Group>
      {shown ? <Textarea label={t("home.prompts.original")} lang="en" value={text} readOnly autosize /> : null}
    </>
  );
}
