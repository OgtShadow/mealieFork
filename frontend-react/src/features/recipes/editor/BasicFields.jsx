import { Group, Stack, Textarea, TextInput, Title } from "@mantine/core";
import { locale, t } from "../../../i18n/i18n.js";
import { recipeTime } from "../../../lib/duration.js";
import { parseMinutes } from "../../../lib/recipeDraft.js";

const TIMES = [["total", "recipe.total-time"], ["prep", "recipe.prep-time"], ["perform", "recipe.perform-time"]];

export function BasicFields({ draft, errors, onChange }) {
  const field = (name, label, props) => ({
    label,
    value: draft[name],
    onChange: event => onChange({ [name]: event.currentTarget.value }),
    error: errors[name] ? t(errors[name]) : null,
    ...props,
  });
  return (
    <Stack gap="md" component="section">
      <Title order={2}>{t("home.edit.basics")}</Title>
      <TextInput {...field("name", t("recipe.recipe-name"))} />
      <Textarea {...field("description", t("recipe.description"))} autosize minRows={2} />
      <Group gap="sm" align="flex-start">
        <TextInput {...field("servings", t("recipe.servings"), { inputMode: "decimal", flex: "1 1 6rem" })} />
        <TextInput {...field("yieldQuantity", t("home.edit.yield"), { inputMode: "decimal", flex: "1 1 6rem" })} />
        <TextInput {...field("yieldText", t("home.edit.yield-text"), { placeholder: t("home.edit.yield-example"), flex: "2 1 10rem" })} />
      </Group>
      {TIMES.map(([time, label]) => (
        <Group key={time} gap="sm" align="flex-start">
          <TextInput
            {...field(`${time}Minutes`, t("home.edit.minutes", { what: t(label) }), { inputMode: "text", flex: "1 1 10rem" })}
            description={recipeTime((parseMinutes(draft[`${time}Minutes`]) ?? 0) * 60, "", locale) || t("home.edit.minutes-hint")}
          />
          <TextInput {...field(`${time}Text`, t("home.edit.time-text"), { description: t("home.edit.time-example"), flex: "1 1 10rem" })} />
        </Group>
      ))}
      <TextInput {...field("source", t("home.edit.source"), { type: "url", inputMode: "url" })} />
    </Stack>
  );
}
