import { Autocomplete, Button, Group, Select, Stack, TagsInput, Text, TextInput, Title } from "@mantine/core";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParseIngredients } from "../../../api/recipeEdit.js";
import { useGroup } from "../../../api/recipeImport.js";
import { useFilterOptions } from "../../../api/recipes.js";
import { locale, t } from "../../../i18n/i18n.js";
import { applyParsed, findByName, insertItem, isUnparsed, moveItem, newIngredient, removeItem } from "../../../lib/recipeDraft.js";
import { RecipeSelect } from "../../../shared/RecipeSelect.jsx";
import { ErrorText } from "../../../ui/ErrorText.jsx";
import { RowMenu } from "../../../ui/RowMenu.jsx";
import classes from "./Editor.module.css";
import { PasteLines } from "./PasteLines.jsx";
import { ReorderButton } from "./ReorderButton.jsx";

const nameOf = item => [item.quantity, item.unit, item.recipe?.name ?? item.food, item.note].filter(Boolean).join(" ");
const EMPTY = [];

export function IngredientFields({ items, errors, onChange, parseNow }) {
  const { data: units = EMPTY } = useFilterOptions("units");
  const { data: foods = EMPTY } = useFilterOptions("foods");
  const update = useCallback(change => onChange(draft => ({ ingredients: change(draft.ingredients) })), [onChange]);
  const add = () => update(list => [...list, newIngredient()]);

  return (
    <section>
      <Title order={2}>{t("recipe.ingredients")}</Title>
      <ParseIngredients items={items} update={update} parseNow={parseNow} />
      <ul className={classes.rows}>
        {items.map((item, index) => (
          <IngredientRow
            key={item.key}
            item={item}
            number={index + 1}
            last={index === items.length - 1}
            error={errors[item.key]}
            units={units}
            foods={foods}
            update={update}
          />
        ))}
      </ul>
      <Group gap="sm">
        <Button variant="outline" onClick={add}>{t("home.edit.add-ingredient")}</Button>
        <PasteLines title={t("home.edit.add-ingredients")} onAdd={lines => update(list => [...list, ...lines.map(note => newIngredient({ note }))])} />
        <ReorderButton
          title={t("home.edit.order-ingredients")}
          rows={items.map((item, index) => ({ id: item.key, name: [item.title && `${item.title}:`, nameOf(item) || t("home.edit.ingredient", { n: index + 1 })].filter(Boolean).join(" ") }))}
          onMove={keys => update(list => keys.map(key => list.find(item => item.key === key)))}
        />
      </Group>
    </section>
  );
}

/** Suggestions for a field with names. A name can be there only once. */
const useNames = options => useMemo(() => [...new Set(options.map(({ name }) => name))], [options]);

// A long recipe has many of these, so typing in one must not draw the others again
const IngredientRow = memo(function IngredientRow({ item, number, last, error, units, foods, update }) {
  const [withSubstitutes, setWithSubstitutes] = useState(item.substitutes.length > 0);
  const [withRecipe, setWithRecipe] = useState(!!item.recipe);
  const unitNames = useNames(units);
  const foodNames = useNames(foods);
  const { key } = item;
  const set = changes => update(list => list.map(other => (other.key === key ? { ...other, ...changes } : other)));
  const insert = step => update(list => insertItem(list, list.findIndex(other => other.key === key) + step, newIngredient()));
  const label = nameOf(item) || t("home.edit.ingredient", { n: number });
  const isNew = (name, options) => name.trim() && options.length > 0 && !findByName(options, name);

  return (
    <li className={classes.row}>
      <div className={classes.fields} role="group" aria-label={label}>
        {item.title === null ? null : (
          <TextInput className={classes.wide} label={t("recipe.section-title")} value={item.title} onChange={event => set({ title: event.currentTarget.value })} />
        )}
        <TextInput className={classes.short} label={t("home.shopping.quantity")} inputMode="text" value={item.quantity} onChange={event => set({ quantity: event.currentTarget.value })} error={error ? t(error) : null} />
        <Autocomplete
          className={classes.short}
          label={t("recipe.unit")}
          data={unitNames}
          limit={20}
          value={item.unit}
          onChange={unit => set({ unit })}
          description={isNew(item.unit, units) ? t("home.edit.new-name") : null}
          inputWrapperOrder={["label", "input", "description"]}
        />
        {withRecipe ? <RecipeSelect className={classes.middle} value={item.recipe} onChange={recipe => set({ recipe })} /> : (
          <Autocomplete
            className={classes.middle}
            label={t("home.shopping.item")}
            data={foodNames}
            limit={20}
            value={item.food}
            onChange={food => set({ food })}
            description={isNew(item.food, foods) ? t("home.edit.new-name") : null}
            inputWrapperOrder={["label", "input", "description"]}
          />
        )}
        <TextInput className={classes.wide} label={t("home.plan.details")} value={item.note} onChange={event => set({ note: event.currentTarget.value })} />
        {withSubstitutes && !withRecipe ? (
          <TagsInput
            className={classes.wide}
            label={t("home.edit.substitutes")}
            description={t("home.edit.enter-hint")}
            data={foodNames}
            limit={20}
            value={item.substitutes}
            onChange={substitutes => set({ substitutes })}
          />
        ) : null}
      </div>
      <RowMenu
        name={label}
        actions={[
          number > 1 && [t("home.plan.up"), () => update(list => moveItem(list, key, -1))],
          !last && [t("home.plan.down"), () => update(list => moveItem(list, key, 1))],
          [t("home.edit.insert-above"), () => insert(0)],
          [t("home.edit.insert-below"), () => insert(1)],
          item.title === null ? [t("home.edit.start-section"), () => set({ title: "" })] : [t("home.edit.remove-section"), () => set({ title: null })],
          withRecipe
            ? [t("home.edit.use-food"), () => { setWithRecipe(false); set({ recipe: null }); }]
            : [t("home.edit.use-recipe"), () => { setWithRecipe(true); set({ food: "" }); }],
          withSubstitutes || withRecipe ? null : [t("home.edit.add-substitutes"), () => setWithSubstitutes(true)],
        ]}
        onRemove={() => update(list => removeItem(list, key))}
      />
    </li>
  );
});

const PARSER = "mealie.parser";
// The language model knows only English recipes. In others it takes the unit for a part of the name.
const defaultParser = locale.startsWith("en") ? "nlp" : "brute";

/** Splits plain texts into an amount, a unit and a food. People check the result in the form. */
function ParseIngredients({ items, update, parseNow }) {
  const { data: group } = useGroup();
  const [saved, setSaved] = useState(() => localStorage.getItem(PARSER) ?? defaultParser);
  const aiEnabled = !!group?.aiProviderSettings?.aiEnabled;
  const parser = saved === "openai" && !aiEnabled ? defaultParser : saved;
  const { mutate, isPending, isError, isSuccess } = useParseIngredients();
  const startedRef = useRef(false);
  const waiting = items.filter(isUnparsed);

  const parse = () => mutate({ parser, items: waiting }, { onSuccess: parsed => update(list => applyParsed(list, parsed, locale)) });

  useEffect(() => {
    // Only once, for a recipe that has just been imported
    if (!parseNow || startedRef.current || waiting.length === 0) return;
    startedRef.current = true;
    parse();
  });

  if (waiting.length === 0) return isSuccess ? <Text role="status" mt="sm">{t("home.edit.parsed")}</Text> : null;
  return (
    <Stack gap="xs" mt="sm" align="flex-start">
      <Text>{t("home.edit.unparsed", waiting.length)}</Text>
      <Group gap="sm" align="flex-end">
        <Select
          label={t("home.edit.parser")}
          data={[
            { value: "brute", label: t("home.edit.parser-brute") },
            { value: "nlp", label: t("home.edit.parser-nlp") },
            ...(aiEnabled ? [{ value: "openai", label: t("home.edit.parser-ai") }] : []),
          ]}
          value={parser}
          onChange={(value) => { setSaved(value); localStorage.setItem(PARSER, value); }}
          allowDeselect={false}
        />
        <Button variant="outline" loading={isPending} onClick={parse}>{t("home.edit.parse")}</Button>
      </Group>
      {isError ? <ErrorText>{t("home.edit.parse-failed")}</ErrorText> : null}
    </Stack>
  );
}
