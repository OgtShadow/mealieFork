import { ActionIcon, Button, FileButton, SimpleGrid, Stack, Switch, TagsInput, Text, Textarea, TextInput, Title } from "@mantine/core";
import { mdiDeleteOutline } from "@mdi/js";
import { useRecipeRights, useUploadAsset } from "../../../api/recipeEdit.js";
import { useFilterOptions } from "../../../api/recipes.js";
import { t } from "../../../i18n/i18n.js";
import { newNote } from "../../../lib/recipeDraft.js";
import { ErrorText } from "../../../ui/ErrorText.jsx";
import { Icon } from "../../../ui/Icon.jsx";
import { NUTRITION } from "../nutrition.js";
import classes from "./Editor.module.css";

const ORGANIZERS = [["recipeCategory", "categories", "recipe.categories"], ["tags", "tags", "tag.tags"], ["tools", "tools", "home.edit.tools"]];
const SETTINGS = [["public", "home.edit.public"], ["showNutrition", "recipe.show-nutrition-values"], ["showAssets", "home.edit.show-assets"], ["disableComments", "recipe.disable-comments"]];

export function MoreFields({ recipe, draft, onChange }) {
  const { canLock } = useRecipeRights(recipe);
  const setSetting = (name, value) => onChange(({ settings }) => ({ settings: { ...settings, [name]: value } }));
  const settings = canLock ? [...SETTINGS, ["locked", "home.edit.locked"]] : SETTINGS;
  return (
    <>
      <Stack gap="md" component="section">
        <Title order={2}>{t("home.edit.organizers")}</Title>
        {ORGANIZERS.map(([field, kind, label]) => <Organizers key={kind} kind={kind} label={t(label)} value={draft[field]} onChange={value => onChange({ [field]: value })} />)}
      </Stack>
      <Notes notes={draft.notes} onChange={onChange} />
      <Stack gap="md" component="section">
        <Title order={2}>{t("recipe.nutrition")}</Title>
        <Text c="dimmed">{t("recipe.per-serving")}</Text>
        <SimpleGrid cols={{ base: 2, xs: 3 }}>
          {NUTRITION.map(([name, label, unit]) => (
            <TextInput
              key={name}
              label={t("home.edit.with-unit", { name: t(label), unit: t(unit) })}
              inputMode="decimal"
              value={draft.nutrition[name] ?? ""}
              onChange={(event) => {
                const { value } = event.currentTarget;
                onChange(({ nutrition }) => ({ nutrition: { ...nutrition, [name]: value } }));
              }}
            />
          ))}
        </SimpleGrid>
      </Stack>
      <Assets recipe={recipe} assets={draft.assets} onChange={onChange} />
      <Stack gap={0} component="section">
        <Title order={2}>{t("recipe.recipe-settings")}</Title>
        {settings.map(([name, label]) => <Switch key={name} label={t(label)} checked={!!draft.settings[name]} onChange={event => setSetting(name, event.currentTarget.checked)} />)}
      </Stack>
    </>
  );
}

function Organizers({ kind, label, value, onChange }) {
  const { data: options = [] } = useFilterOptions(kind);
  return (
    <TagsInput
      label={label}
      description={t("home.edit.enter-hint")}
      data={[...new Set(options.map(({ name }) => name))]}
      limit={50}
      value={value}
      onChange={onChange}
    />
  );
}

function Notes({ notes, onChange }) {
  const set = (key, changes) => onChange(draft => ({ notes: draft.notes.map(note => (note.key === key ? { ...note, ...changes } : note)) }));
  return (
    <section>
      <Title order={2}>{t("recipe.notes")}</Title>
      <ul className={classes.rows}>
        {notes.map(({ key, title, text }) => (
          <li key={key} className={classes.row}>
            <div className={classes.fields}>
              <TextInput className={classes.wide} label={t("recipe.title")} value={title} onChange={event => set(key, { title: event.currentTarget.value })} />
              <Textarea className={classes.wide} label={t("home.edit.note-text")} value={text} onChange={event => set(key, { text: event.currentTarget.value })} autosize minRows={2} />
            </div>
            <ActionIcon color="danger" aria-label={t("home.edit.remove", { name: title || t("recipe.note") })} onClick={() => onChange(draft => ({ notes: draft.notes.filter(note => note.key !== key) }))}>
              <Icon path={mdiDeleteOutline} />
            </ActionIcon>
          </li>
        ))}
      </ul>
      <Button variant="outline" onClick={() => onChange(draft => ({ notes: [...draft.notes, newNote()] }))}>{t("home.edit.add-note")}</Button>
    </section>
  );
}

function Assets({ recipe, assets, onChange }) {
  const upload = useUploadAsset(recipe.slug);
  return (
    <section>
      <Title order={2}>{t("home.edit.assets")}</Title>
      <ul className={classes.rows}>
        {assets.map(asset => (
          <li key={asset.fileName} className={classes.asset}>
            {asset.name}
            <ActionIcon color="danger" aria-label={t("home.edit.remove", { name: asset.name })} onClick={() => onChange(draft => ({ assets: draft.assets.filter(other => other !== asset) }))}>
              <Icon path={mdiDeleteOutline} />
            </ActionIcon>
          </li>
        ))}
      </ul>
      {upload.isError ? <ErrorText>{t("home.edit.upload-failed")}</ErrorText> : null}
      <FileButton onChange={file => file && upload.mutate(file, { onSuccess: asset => onChange(draft => ({ assets: [...draft.assets, asset] })) })}>
        {props => <Button {...props} variant="outline" loading={upload.isPending}>{t("home.edit.add-asset")}</Button>}
      </FileButton>
    </section>
  );
}
