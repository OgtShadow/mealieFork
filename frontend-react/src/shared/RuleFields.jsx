import { ActionIcon, Button, MultiSelect, SegmentedControl, Select, Stack, Text, Textarea, TextInput } from "@mantine/core";
import { mdiDeleteOutline } from "@mdi/js";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api, unwrap } from "../api/client.js";
import { labels } from "../api/resource.js";
import { useFilterOptions } from "../api/recipes.js";
import { t } from "../i18n/i18n.js";
import { FIELDS, hasNoValue, newRule, operatorsOf, readRules, writeRules } from "../lib/recipeRules.js";
import { Icon } from "../ui/Icon.jsx";
import classes from "./RuleFields.module.css";

const toOptions = items => items.map(({ id, name, fullName, username }) => ({ value: id, label: name ?? fullName ?? username }));

const useHouseholds = () => useQuery({ queryKey: ["household", "all"], queryFn: () => unwrap(api.households.getAll(1, -1)), select: data => data.items });
const usePeople = () => useQuery({ queryKey: ["household", "members"], queryFn: () => unwrap(api.groups.fetchMembers()), select: data => data.items });
const HOOKS = { labels: labels.useAll, households: useHouseholds, users: usePeople };

/**
 * Chooses recipes by rules, see lib/recipeRules.js. `filter` is the saved filter of the server, and `text` the same as a text.
 * `onChange` gets the new text.
 */
export function RuleFields({ filter, text, onChange }) {
  const [state, setState] = useState(() => readRules(filter));
  if (!state) return <Textarea label={t("home.rules.text")} description={t("home.rules.text-hint")} value={text} onChange={event => onChange(event.currentTarget.value)} autosize />;

  const change = (changes) => {
    const next = { ...state, ...changes };
    setState(next);
    onChange(writeRules(next));
  };
  const setRule = (index, rule) => change({ rules: state.rules.with(index, rule) });
  return (
    <Stack gap="sm" role="group" aria-label={t("home.rules.title")}>
      <Text fw="var(--weight-bold)">{t("home.rules.title")}</Text>
      {state.rules.length === 0 ? <Text c="dimmed">{t("home.rules.none")}</Text> : null}
      {state.rules.length > 1 ? (
        <SegmentedControl
          fullWidth
          aria-label={t("home.rules.join")}
          data={[{ value: "all", label: t("home.rules.all") }, { value: "any", label: t("home.rules.any") }]}
          value={state.any ? "any" : "all"}
          onChange={value => change({ any: value === "any" })}
        />
      ) : null}
      <ul className={classes.rules}>
        {state.rules.map((rule, index) => (
          // The rules have no ids, and people change them only one by one
          // eslint-disable-next-line @eslint-react/no-array-index-key
          <Rule key={index} rule={rule} onChange={next => setRule(index, next)} onRemove={() => change({ rules: state.rules.toSpliced(index, 1) })} />
        ))}
      </ul>
      <Button variant="outline" onClick={() => change({ rules: [...state.rules, newRule()] })}>{t("home.rules.add")}</Button>
    </Stack>
  );
}

function Rule({ rule, onChange, onRemove }) {
  const { kind, type, label } = FIELDS[rule.field];
  const fields = Object.entries(FIELDS).map(([value, field]) => ({ value, label: t(field.label) }));
  return (
    <li className={classes.rule}>
      <Select className={classes.field} aria-label={t("home.rules.field")} data={fields} value={rule.field} onChange={field => onChange(newRule(field))} allowDeselect={false} />
      <Select
        className={classes.field}
        aria-label={t("home.rules.operator", { name: t(label) })}
        data={operatorsOf(rule.field).map(([value, name]) => ({ value, label: t(name) }))}
        value={rule.operator}
        onChange={operator => onChange({ ...rule, operator })}
        allowDeselect={false}
      />
      {hasNoValue(rule) ? null : kind
        ? <Values key={kind} kind={kind} label={t(label)} value={rule.values} onChange={values => onChange({ ...rule, values })} />
        : (
            <TextInput
              className={classes.value}
              aria-label={type === "days" ? t("home.rules.days") : t(label)}
              placeholder={type === "days" ? t("home.rules.days") : null}
              type={type === "date" ? "date" : "text"}
              inputMode={type === "date" ? undefined : "decimal"}
              value={rule.value}
              onChange={event => onChange({ ...rule, value: event.currentTarget.value })}
            />
          )}
      <ActionIcon color="danger" aria-label={t("home.edit.remove", { name: t(label) })} onClick={onRemove}><Icon path={mdiDeleteOutline} /></ActionIcon>
    </li>
  );
}

// The kind never changes for one mounted component (see its key), so the hook is always the same one
function Values({ kind, ...props }) {
  return HOOKS[kind] ? <OtherValues useAll={HOOKS[kind]} {...props} /> : <OptionValues kind={kind} {...props} />;
}
const OptionValues = ({ kind, ...props }) => <ValueSelect options={useFilterOptions(kind).data} {...props} />;
const OtherValues = ({ useAll, ...props }) => <ValueSelect options={useAll().data} {...props} />;

const ValueSelect = ({ options = [], label, value, onChange }) => (
  <MultiSelect className={classes.value} aria-label={label} placeholder={value.length === 0 ? t("home.rules.choose") : null} data={toOptions(options)} value={value} onChange={onChange} searchable limit={100} />
);
