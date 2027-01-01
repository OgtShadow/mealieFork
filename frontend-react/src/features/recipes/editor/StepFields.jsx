import { Button, Group, MultiSelect, Textarea, TextInput, Title } from "@mantine/core";
import { memo, useCallback, useMemo, useState } from "react";
import { t } from "../../../i18n/i18n.js";
import { insertItem, mergeStep, moveItem, newStep, removeItem } from "../../../lib/recipeDraft.js";
import { RowMenu } from "../../../ui/RowMenu.jsx";
import classes from "./Editor.module.css";
import { PasteLines } from "./PasteLines.jsx";
import { ReorderButton } from "./ReorderButton.jsx";

const short = text => (text.length > 60 ? `${text.slice(0, 60)}…` : text);

export function StepFields({ steps, ingredients, errors, onChange }) {
  const update = useCallback(change => onChange(draft => ({ steps: change(draft.steps) })), [onChange]);
  const options = useMemo(() => ingredients
    .map(({ key, recipe, food, note }) => ({ value: key, label: recipe?.name ?? (food || note) }))
    .filter(({ label }) => label), [ingredients]);
  return (
    <section>
      <Title order={2}>{t("home.edit.steps")}</Title>
      <ol className={classes.rows}>
        {steps.map((step, index) => (
          <StepRow key={step.key} step={step} number={index + 1} last={index === steps.length - 1} error={errors[step.key]} options={options} update={update} />
        ))}
      </ol>
      <Group gap="sm">
        <Button variant="outline" onClick={() => update(list => [...list, newStep()])}>{t("home.edit.add-step")}</Button>
        <PasteLines title={t("home.edit.add-steps")} onAdd={lines => update(list => [...list, ...lines.map(text => newStep({ text }))])} />
        <ReorderButton
          title={t("home.edit.order-steps")}
          rows={steps.map((step, index) => ({ id: step.key, name: short(step.summary || step.text) || t("home.recipe.step", { n: index + 1 }) }))}
          onMove={keys => update(list => keys.map(key => list.find(step => step.key === key)))}
        />
      </Group>
    </section>
  );
}

const StepRow = memo(function StepRow({ step, number, last, error, options, update }) {
  const [withDetails, setWithDetails] = useState(!!step.summary || !!step.minutes || step.ingredients.length > 0);
  const { key } = step;
  const set = changes => update(list => list.map(other => (other.key === key ? { ...other, ...changes } : other)));
  const insert = by => update(list => insertItem(list, list.findIndex(other => other.key === key) + by, newStep()));
  const known = new Set(options.map(({ value }) => value));
  const name = t("home.recipe.step", { n: number });

  return (
    <li className={classes.row}>
      <div className={classes.fields} role="group" aria-label={name}>
        {step.title === null ? null : (
          <TextInput className={classes.wide} label={t("recipe.section-title")} value={step.title} onChange={event => set({ title: event.currentTarget.value })} />
        )}
        <Textarea className={classes.wide} label={name} value={step.text} onChange={event => set({ text: event.currentTarget.value })} autosize minRows={2} />
        {withDetails ? (
          <>
            <TextInput className={classes.middle} label={t("home.edit.step-title")} value={step.summary} onChange={event => set({ summary: event.currentTarget.value })} />
            <TextInput className={classes.short} label={t("home.edit.step-minutes")} value={step.minutes} onChange={event => set({ minutes: event.currentTarget.value })} error={error ? t(error) : null} />
            <MultiSelect
              className={classes.wide}
              label={t("home.edit.step-ingredients")}
              description={t("home.edit.step-ingredients-hint")}
              data={options}
              // A removed ingredient is not an option any more
              value={step.ingredients.filter(id => known.has(id))}
              onChange={ingredients => set({ ingredients })}
              searchable
            />
          </>
        ) : null}
      </div>
      <RowMenu
        name={name}
        actions={[
          withDetails ? null : [t("home.edit.step-details"), () => setWithDetails(true)],
          number > 1 && [t("home.plan.up"), () => update(list => moveItem(list, key, -1))],
          !last && [t("home.plan.down"), () => update(list => moveItem(list, key, 1))],
          number > 1 && [t("home.edit.merge"), () => update(list => mergeStep(list, key))],
          [t("home.edit.insert-above"), () => insert(0)],
          [t("home.edit.insert-below"), () => insert(1)],
          step.title === null ? [t("home.edit.start-section"), () => set({ title: "" })] : [t("home.edit.remove-section"), () => set({ title: null })],
        ]}
        onRemove={() => update(list => removeItem(list, key))}
      />
    </li>
  );
});
