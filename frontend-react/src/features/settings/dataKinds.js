import { t } from "../../i18n/i18n.js";

const NAME = () => ({ name: "name", label: t("general.name"), required: true });
const STANDARD_UNITS = ["milliliter", "liter", "gram", "kilogram", "fluid_ounce", "cup", "ounce", "pound"];
const names = aliases => (aliases ?? []).map(({ name }) => name);
/** An alias in the list keeps its other data */
const toAliases = (texts, before) => texts.map(name => before?.find(alias => alias.name === name) ?? { name });

/** What the household has at home: the server keeps the households that have it. */
const withHousehold = (list = [], slug, has) => [...list.filter(other => other !== slug), ...(has ? [slug] : [])];

const foodFields = labels => [
  NAME(),
  { name: "pluralName", label: t("general.plural-name") },
  { name: "labelId", type: "select", label: t("home.data.label"), hint: t("home.data.label-hint"), options: labels.map(({ id, name }) => ({ value: id, label: name })) },
  { name: "aliases", type: "names", label: t("home.data.aliases"), hint: t("home.data.aliases-hint") },
  { name: "description", label: t("recipe.description") },
  { name: "onHand", type: "switch", label: t("home.data.on-hand"), hint: t("home.data.on-hand-hint") },
];

/** `fields` gives the fields of the form, and gets all labels. `filter` is the name of the recipe filter with this kind. */
export const KINDS = {
  "foods": {
    resource: "foods", title: "home.data.foods", filter: "foods", merge: true, unused: true, seed: true, fields: foodFields,
    blank: { name: "", pluralName: "", description: "", labelId: null, aliases: [] },
    toForm: ({ label, ...item }, slug) => ({ ...item, labelId: item.labelId ?? label?.id ?? null, aliases: names(item.aliases), onHand: !!item.householdsWithIngredientFood?.includes(slug) }),
    toItem: ({ onHand, aliases, ...values }, slug, before) => ({
      ...values, pluralName: values.pluralName || null, aliases: toAliases(aliases, before.aliases),
      householdsWithIngredientFood: withHousehold(before.householdsWithIngredientFood, slug, onHand),
    }),
    meta: (item, slug) => [item.label?.name, item.householdsWithIngredientFood?.includes(slug) && t("home.data.on-hand")].filter(Boolean).join(", "),
  },
  "units": {
    resource: "units", title: "home.data.units", merge: true, seed: true,
    fields: () => [
      NAME(),
      { name: "pluralName", label: t("general.plural-name") },
      { name: "abbreviation", label: t("data-pages.units.abbreviation") },
      { name: "pluralAbbreviation", label: t("data-pages.units.plural-abbreviation") },
      { name: "useAbbreviation", type: "switch", label: t("home.data.use-abbreviation") },
      { name: "fraction", type: "switch", label: t("home.data.fraction"), hint: t("home.data.fraction-hint") },
      { name: "aliases", type: "names", label: t("home.data.aliases"), hint: t("home.data.aliases-hint") },
      { name: "standardQuantity", type: "number", label: t("home.data.standard-quantity"), hint: t("home.data.standard-hint") },
      { name: "standardUnit", type: "select", label: t("home.data.standard-unit"), options: STANDARD_UNITS.map(value => ({ value, label: t(`data-pages.units.standard-unit-labels.${value.replace("_", "-")}`) })) },
    ],
    blank: { name: "", pluralName: "", abbreviation: "", pluralAbbreviation: "", description: "", useAbbreviation: false, fraction: true, aliases: [] },
    toForm: item => ({ ...item, aliases: names(item.aliases) }),
    toItem: ({ aliases, ...values }, _, before) => ({
      ...values, pluralName: values.pluralName || null, pluralAbbreviation: values.pluralAbbreviation || null, aliases: toAliases(aliases, before.aliases),
    }),
    meta: item => item.abbreviation,
  },
  "labels": {
    resource: "labels", title: "home.data.labels", text: "home.data.labels-text", merge: true, unused: true,
    fields: () => [NAME(), { name: "color", type: "color", label: t("home.data.color"), required: true }],
    // The color of a new label is data that people change, not a part of the look. token-check-ignore
    blank: { name: "", color: "#2F6B4A" }, // token-check-ignore
    color: item => item.color,
  },
  "categories": { resource: "categories", title: "category.categories", filter: "categories", merge: true, unused: true, fields: () => [NAME()], blank: { name: "" } },
  "tags": { resource: "tags", title: "tag.tags", filter: "tags", merge: true, unused: true, fields: () => [NAME()], blank: { name: "" } },
  "tools": {
    resource: "tools", title: "home.edit.tools", filter: "tools", merge: true, unused: true,
    fields: () => [NAME(), { name: "onHand", type: "switch", label: t("home.data.have-tool"), hint: t("home.data.have-tool-hint") }],
    blank: { name: "" },
    toForm: (item, slug) => ({ ...item, onHand: !!item.householdsWithTool?.includes(slug) }),
    toItem: ({ onHand, ...values }, slug, before) => ({ ...values, householdsWithTool: withHousehold(before.householdsWithTool, slug, onHand) }),
    meta: (item, slug) => (item.householdsWithTool?.includes(slug) ? t("home.data.have-tool") : null),
  },
  "recipe-actions": {
    resource: "recipeActions", title: "home.data.recipe-actions", text: "home.data.recipe-actions-text",
    fields: () => [
      { name: "title", label: t("home.data.action-name"), required: true },
      { name: "url", label: t("general.url"), hint: t("home.data.action-url-hint", { slug: "${slug}" }), required: true },
      { name: "actionType", type: "select", required: true, label: t("home.data.action-type"), options: [{ value: "link", label: t("home.data.action-link") }, { value: "post", label: t("home.data.action-post") }] },
    ],
    blank: { title: "", url: "", actionType: "link" },
    nameOf: item => item.title,
    meta: item => item.url,
  },
};
