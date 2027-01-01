import { Button, ColorInput, MultiSelect, PasswordInput, Select, Stack, TagsInput, Text, Textarea, TextInput } from "@mantine/core";
import { useRef, useState } from "react";
import { locale, t } from "../i18n/i18n.js";
import { formatNumber } from "../lib/quantity.js";
import { parseQuantity } from "../lib/shoppingItems.js";
import { ErrorText } from "./ErrorText.jsx";
import classes from "./FieldsForm.module.css";
import { SwitchRow } from "./SwitchRow.jsx";
import { useUnsaved } from "./unsaved.js";

const INPUTS = { text: TextInput, email: TextInput, url: TextInput, time: TextInput, date: TextInput, number: TextInput, textarea: Textarea, password: PasswordInput, color: ColorInput };
const LISTS = { select: Select, multi: MultiSelect, names: TagsInput };

/** The form keeps texts, also for numbers, so people can type anything on the way. */
const toText = ({ type }, value) => {
  if (type === "switch") return !!value;
  if (type === "multi" || type === "names") return value ?? [];
  if (type === "select") return value === undefined || value === null ? null : String(value);
  if (type === "number") return formatNumber(value, locale);
  if (type === "time") return (value ?? "").slice(0, 5);
  return value ?? "";
};

function check({ type, required, check: own }, value, values) {
  const empty = value === null || value.length === 0 || (typeof value === "string" && !value.trim());
  if (empty) return required && value !== false ? "home.form.required" : null;
  if (type === "email" && !/^\S+@\S+$/.test(value.trim())) return "home.form.email-wrong";
  if (type === "url" && !URL.canParse(value.trim())) return "home.form.url-wrong";
  if (type === "number" && parseQuantity(value) === null) return "home.shopping.quantity-wrong";
  return own?.(value, values) ?? null;
}

const toValue = ({ type, trim = true }, value) => {
  if (type === "number") return value.trim() ? parseQuantity(value) : null;
  if (typeof value === "string" && type !== "password" && trim) return value.trim();
  return value;
};

/**
 * A form made of a list of fields: { name, type, label, hint, options, required, disabled, check }.
 * The types are text (default), textarea, email, url, password, number, time, date, color, switch, select, multi and names.
 * `fields` can be a function of the values, for a field that depends on another one. `section` starts a group with a title.
 * `render({ value, onChange })` shows a field of its own kind.
 * `save` is a mutation. It gets the initial values with the changes. Give the form another `key` to start again.
 */
export function FieldsForm({ fields, initial, save, submit = t("general.save"), done = t("home.form.saved"), error, guard = false, onSaved, actions, submitVariant }) {
  const list = values => (typeof fields === "function" ? fields(values) : fields).filter(Boolean);
  const [start, setStart] = useState(() => Object.fromEntries(list(initial).map(field => [field.name, field.render ? initial[field.name] : toText(field, initial[field.name])])));
  const [values, setValues] = useState(start);
  const [checked, setChecked] = useState(false);
  const formRef = useRef(null);
  const dirty = Object.keys(values).some(name => values[name] !== start[name]);
  const release = useUnsaved(guard && dirty);
  const shown = list({ ...initial, ...values });
  const read = field => values[field.name] ?? toText(field, initial[field.name]);
  const errorOf = field => (field.render || field.disabled ? null : check(field, read(field), values));

  const send = (event) => {
    event.preventDefault();
    // A dialog is a part of the page below it, and its form must not send the form of the page
    event.stopPropagation();
    setChecked(true);
    if (shown.some(errorOf)) {
      requestAnimationFrame(() => formRef.current?.querySelector("[aria-invalid=true]")?.focus());
      return;
    }
    const result = { ...initial, ...Object.fromEntries(shown.map(field => [field.name, field.render ? values[field.name] : toValue(field, read(field))])) };
    save.mutate(result, {
      onSuccess: (data) => {
        setStart(values);
        setChecked(false);
        if (onSaved) {
          release();
          onSaved(data, result);
        }
      },
    });
  };

  return (
    <form ref={formRef} onSubmit={send} noValidate>
      <Stack gap="md">
        {shown.map(field => (
          <Field
            key={field.name}
            field={field}
            value={field.render ? values[field.name] : read(field)}
            error={checked && errorOf(field) ? t(errorOf(field)) : null}
            onChange={value => setValues(current => ({ ...current, [field.name]: value, ...field.also?.(value) }))}
          />
        ))}
        {save.isError ? <ErrorText>{(typeof error === "function" ? error(save.error) : error) ?? t("home.recipe.save-failed")}</ErrorText> : null}
        <Text role="status">{save.isSuccess && !dirty && !onSaved ? done : null}</Text>
        <Button type="submit" className={classes.submit} variant={submitVariant} loading={save.isPending}>{submit}</Button>
        {actions?.({ ...initial, ...values })}
      </Stack>
    </form>
  );
}

function Field({ field, value, error, onChange }) {
  const { type = "text", label, hint, options, disabled, autoComplete, placeholder, render } = field;
  if (render) return render({ value, onChange });
  if (type === "switch") {
    return <SwitchRow label={label} description={hint} checked={value} disabled={disabled} onChange={onChange} />;
  }
  const shared = { label, description: hint, disabled, error, placeholder };
  if (LISTS[type]) {
    const List = LISTS[type];
    return <List {...shared} data={options} value={value} onChange={onChange} searchable={type !== "names" && options?.length > 8} clearable={type === "select" && !field.required} allowDeselect={type === "select" ? !field.required : undefined} limit={100} />;
  }
  const Input = INPUTS[type];
  const props = {
    ...shared,
    value,
    autoComplete: autoComplete ?? "off",
    ...(type === "color" ? { onChange, closeOnColorSwatchClick: true, eyeDropperButtonProps: { "aria-label": t("home.form.pick-color") } } : { onChange: event => onChange(event.currentTarget.value) }),
    ...(["email", "url", "time", "date"].includes(type) ? { type } : {}),
    ...(type === "number" ? { inputMode: "decimal" } : {}),
    ...(type === "textarea" ? { autosize: true, minRows: 2 } : {}),
    ...(type === "password" ? { visibilityToggleButtonProps: { "aria-label": t("home.login.show-password") } } : {}),
  };
  return <Input {...props} />;
}
