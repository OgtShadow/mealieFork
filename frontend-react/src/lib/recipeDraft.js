import { foodName, formatNumber } from "./quantity.js";
import { parseQuantity } from "./shoppingItems.js";
import { uuid } from "./uuid.js";

/**
 * The form of a recipe. Numbers are texts, as people type them, and foods, units, tags and so on are names.
 * `source` keeps the original item, so the parts that the form does not show are saved again.
 */
const TIMES = ["total", "prep", "perform"];
const ORGANIZERS = ["recipeCategory", "tags", "tools"];
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

const substituteText = ({ substituteFood, note }) => [foodName(substituteFood, false), note].filter(Boolean).join(" ");

export function toDraft(recipe, locale) {
  const number = value => formatNumber(value, locale);
  return {
    name: recipe.name,
    description: recipe.description ?? "",
    servings: number(recipe.recipeServings),
    yieldQuantity: number(recipe.recipeYieldQuantity),
    yieldText: recipe.recipeYield ?? "",
    ...Object.fromEntries(TIMES.flatMap(time => [
      [`${time}Minutes`, number((recipe[`${time}TimeSeconds`] ?? 0) / 60)],
      [`${time}Text`, recipe[`${time}Time`] ?? ""],
    ])),
    source: recipe.orgURL ?? "",
    ...Object.fromEntries(ORGANIZERS.map(kind => [kind, recipe[kind].map(({ name }) => name)])),
    ingredients: recipe.recipeIngredient.map(item => ({
      key: item.referenceId ?? uuid(),
      source: item,
      title: item.title || null,
      quantity: number(item.quantity),
      unit: item.unit?.name ?? "",
      food: item.food?.name ?? "",
      recipe: item.referencedRecipe ?? null,
      note: item.note ?? "",
      substitutes: (item.substitutions ?? []).map(substituteText),
    })),
    steps: recipe.recipeInstructions.map(step => ({
      key: step.id ?? uuid(),
      source: step,
      title: step.title || null,
      summary: step.summary ?? "",
      text: step.text,
      minutes: number((step.durationSeconds ?? 0) / 60),
      ingredients: (step.ingredientReferences ?? []).map(({ referenceId }) => referenceId).filter(Boolean),
    })),
    notes: recipe.notes.map(note => ({ key: note.referenceId ?? uuid(), title: note.title, text: note.text })),
    nutrition: Object.fromEntries(Object.entries(recipe.nutrition ?? {}).map(([name, value]) => [name, value ?? ""])),
    settings: recipe.settings ?? {},
    assets: recipe.assets ?? [],
  };
}

export const newIngredient = (values = {}) =>
  ({ key: uuid(), source: {}, title: null, quantity: "", unit: "", food: "", recipe: null, note: "", substitutes: [], ...values });
export const newStep = (values = {}) => ({ key: uuid(), source: {}, title: null, summary: "", text: "", minutes: "", ingredients: [], ...values });
export const newNote = () => ({ key: uuid(), title: "", text: "" });

/** One item for each line of a pasted text, without the bullets and the numbers of a list. */
export const splitLines = text =>
  text.split("\n").map(line => line.replace(/^\s*(?:[-*•–]\s+|\d+[.)]\s+)/, "").trim()).filter(Boolean);

/** Removes an item. The section that it started goes on with the next item. */
export function removeItem(items, key) {
  const index = items.findIndex(item => item.key === key);
  const { title } = items[index];
  return items
    .map((item, place) => (place === index + 1 && title && item.title === null ? { ...item, title } : item))
    .filter(item => item.key !== key);
}

export const insertItem = (items, index, item) => items.toSpliced(index, 0, item);

export function moveItem(items, key, step) {
  const index = items.findIndex(item => item.key === key);
  const target = index + step;
  if (target < 0 || target >= items.length) return items;
  return items.toSpliced(index, 1).toSpliced(target, 0, items[index]);
}

/** Joins a step with the one before it. */
export function mergeStep(steps, key) {
  const index = steps.findIndex(step => step.key === key);
  if (index < 1) return steps;
  const [before, step] = [steps[index - 1], steps[index]];
  const merged = {
    ...before,
    text: [before.text, step.text].filter(Boolean).join("\n\n"),
    ingredients: [...new Set([...before.ingredients, ...step.ingredients])],
  };
  return steps.toSpliced(index - 1, 2, merged);
}

/** Minutes as "90", "1:30" or "1,5". Gives 0 for an empty text and null for anything else. */
export function parseMinutes(text) {
  const [, hours, minutes] = /^\s*(\d+):([0-5]?\d)\s*$/.exec(text) ?? [];
  return hours ? Number(hours) * 60 + Number(minutes) : parseQuantity(text);
}

const isEmptyIngredient = item => !item.title && !item.quantity.trim() && !item.unit.trim() && !item.food.trim() && !item.recipe && !item.note.trim();
const isEmptyStep = step => !step.title && !step.summary.trim() && !step.text.trim();
const isEmptyNote = note => !note.title.trim() && !note.text.trim();

/** What is wrong with the form: a map from the field to the key of a text. */
export function checkDraft(draft) {
  const errors = {};
  if (!draft.name.trim()) errors.name = "home.edit.name-missing";
  for (const field of ["servings", "yieldQuantity"]) {
    if (parseQuantity(draft[field]) === null) errors[field] = "home.shopping.quantity-wrong";
  }
  for (const time of TIMES) {
    if (parseMinutes(draft[`${time}Minutes`]) === null) errors[`${time}Minutes`] = "home.edit.minutes-wrong";
  }
  draft.ingredients.forEach((item) => {
    if (parseQuantity(item.quantity) === null) errors[item.key] = "home.shopping.quantity-wrong";
  });
  draft.steps.forEach((step) => {
    if (parseMinutes(step.minutes) === null) errors[step.key] = "home.edit.minutes-wrong";
  });
  return errors;
}

/** Finds a food, a unit or a tag by any of its names. */
export const findByName = (options, name) =>
  options.find(option => same(option.name, name))
  ?? options.find(({ pluralName, abbreviation, pluralAbbreviation, aliases = [] }) =>
    [pluralName, abbreviation, pluralAbbreviation, ...aliases.map(alias => alias.name)].some(other => other && same(other, name)));

/** The names in the form that the server does not know yet: { units, foods, categories, tags, tools }. */
export function missingNames(draft, options) {
  const missing = (kind, names) => {
    const found = new Map();
    for (const name of names.map(text => text.trim()).filter(Boolean)) {
      if (!findByName(options[kind], name) && !found.has(name.toLowerCase())) found.set(name.toLowerCase(), name);
    }
    return [...found.values()];
  };
  const items = draft.ingredients.filter(item => !item.recipe);
  // An unchanged name is known, also when the list of foods does not have it
  const changed = field => items.filter(item => item[field] !== (item.source[field]?.name ?? "")).map(item => item[field]);
  return {
    units: missing("units", [...changed("unit"), ...draft.ingredients.filter(item => item.recipe).map(item => item.unit)]),
    foods: missing("foods", changed("food")),
    categories: missing("categories", draft.recipeCategory),
    tags: missing("tags", draft.tags),
    tools: missing("tools", draft.tools),
  };
}

/** The recipe for the server. `options` must have all names of the form, see missingNames. */
export function fromDraft(draft, recipe, options, locale) {
  // An untouched field may show a rounded number
  const number = (text, before, parse = parseQuantity) => (text === formatNumber(before, locale) ? before ?? 0 : parse(text));
  const seconds = (text, before) => Math.round(number(text, (before ?? 0) / 60, parseMinutes) * 60) || null;
  const named = (kind, name, before) => (!name.trim() ? null : before?.name === name ? before : findByName(options[kind], name));

  const toSubstitution = (text, before = []) => {
    const old = before.find(item => substituteText(item) === text);
    if (old) return old;
    const food = findByName(options.foods, text);
    return food ? { substituteFoodId: food.id, note: null } : { substituteFoodId: null, note: text };
  };

  const saved = {
    ...recipe,
    name: draft.name.trim(),
    description: draft.description.trim(),
    recipeServings: number(draft.servings, recipe.recipeServings),
    recipeYieldQuantity: number(draft.yieldQuantity, recipe.recipeYieldQuantity),
    recipeYield: draft.yieldText.trim(),
    ...Object.fromEntries(TIMES.flatMap(time => [
      [`${time}TimeSeconds`, seconds(draft[`${time}Minutes`], recipe[`${time}TimeSeconds`])],
      [`${time}Time`, draft[`${time}Text`].trim() || null],
    ])),
    orgURL: draft.source.trim() || null,
    recipeCategory: draft.recipeCategory.map(name => findByName(recipe.recipeCategory, name) ?? findByName(options.categories, name)),
    tags: draft.tags.map(name => findByName(recipe.tags, name) ?? findByName(options.tags, name)),
    tools: draft.tools.map(name => findByName(recipe.tools, name) ?? findByName(options.tools, name)),
    recipeIngredient: draft.ingredients.filter(item => !isEmptyIngredient(item)).map(({ key, source, title, quantity, unit, food, recipe: used, note, substitutes }) => ({
      ...source,
      referenceId: key,
      title: title?.trim() || null,
      quantity: number(quantity, source.quantity),
      unit: named("units", unit, source.unit),
      food: used ? null : named("foods", food, source.food),
      referencedRecipe: used,
      note: note.trim(),
      // The server makes it again from the parts
      display: "",
      substitutions: used ? [] : substitutes.map(text => toSubstitution(text, source.substitutions)),
    })),
    recipeInstructions: draft.steps.filter(step => !isEmptyStep(step)).map(({ key, source, title, summary, text, minutes, ingredients }) => ({
      ...source,
      id: key,
      title: title?.trim() ?? "",
      summary: summary.trim(),
      text: text.trim(),
      durationSeconds: seconds(minutes, source.durationSeconds),
      ingredientReferences: ingredients.map(referenceId => ({ referenceId })),
    })),
    notes: draft.notes.filter(note => !isEmptyNote(note)).map(({ key, title, text }) => ({ referenceId: key, title: title.trim(), text: text.trim() })),
    nutrition: Object.fromEntries(Object.entries(draft.nutrition).map(([name, value]) => [name, value.trim() || null])),
    settings: draft.settings,
    assets: draft.assets,
  };
  // The image has its own requests, and the server keeps the one that it has
  delete saved.image;
  return saved;
}

/** An ingredient that is only a text, so the parser can split it into an amount, a unit and a food. */
export const isUnparsed = item => !item.food.trim() && !item.recipe && !item.unit.trim() && !item.quantity.trim() && !!item.note.trim();

/** Fills the ingredients with the answers of the parser: a map from the key to { quantity, unit, food, note }. */
export const applyParsed = (items, parsed, locale) => items.map((item) => {
  const result = parsed.get(item.key);
  if (!result || !isUnparsed(item)) return item;
  const food = result.food?.name ?? "";
  return {
    ...item,
    source: { ...item.source, originalText: item.source.originalText || item.note, unit: result.unit?.id ? result.unit : null, food: result.food?.id ? result.food : null, quantity: result.quantity },
    quantity: formatNumber(result.quantity, locale),
    unit: result.unit?.name ?? "",
    food,
    // Without a food the note must still say what it is
    note: result.note?.trim() || (food ? "" : item.note),
  };
});
