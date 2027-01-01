import { parseQuantity } from "./shoppingItems.js";

/**
 * Rules that choose recipes for a cookbook, the meal plan and the finder. The server keeps them as a text:
 *   tags.id IN ["1"] AND rating >= 4
 * Here a rule is { field, operator, values, value }. `values` are ids, and `value` is a text as people type it.
 */
export const FIELDS = {
  "recipe_category.id": { label: "category.categories", kind: "categories" },
  "tags.id": { label: "tag.tags", kind: "tags" },
  "recipe_ingredient.food.id": { label: "recipe.ingredients", kind: "foods" },
  "recipe_ingredient.food.label_id": { label: "data-pages.foods.food-label", kind: "labels" },
  "tools.id": { label: "home.edit.tools", kind: "tools" },
  "household_id": { label: "household.households", kind: "households" },
  "user_id": { label: "general.owners", kind: "users" },
  "favorited_by.id": { label: "general.favorites", kind: "users" },
  "rating": { label: "general.rating", type: "number" },
  "total_time_seconds": { label: "home.rules.minutes", type: "minutes" },
  "last_made": { label: "home.rules.last-made", type: "days" },
  "created_at": { label: "general.date-created", type: "date" },
  "updated_at": { label: "general.date-updated", type: "date" },
};

const IDS = [["IN", "query-filter.relational-keywords.is-one-of"], ["NOT IN", "query-filter.relational-keywords.is-not-one-of"], ["CONTAINS ALL", "query-filter.relational-keywords.contains-all-of"]];
const COMPARE = [
  [">=", "query-filter.relational-operators.is-greater-than-or-equal-to"], ["<=", "query-filter.relational-operators.is-less-than-or-equal-to"],
  ["=", "query-filter.relational-operators.equals"], ["<>", "query-filter.relational-operators.does-not-equal"],
  [">", "query-filter.relational-operators.is-greater-than"], ["<", "query-filter.relational-operators.is-less-than"],
];
const EMPTY = [["IS", "query-filter.relational-operators.has-no-value"], ["IS NOT", "query-filter.relational-operators.has-a-value"]];
const OPERATORS = {
  number: [...COMPARE, ...EMPTY],
  minutes: [["<=", COMPARE[1][1]], [">=", COMPARE[0][1]], COMPARE[5], COMPARE[4], ...EMPTY],
  days: [["<=", "query-filter.relational-operators.is-older-than"], [">=", "query-filter.relational-operators.is-newer-than"], ...EMPTY],
  date: COMPARE,
};

/** The operators of a field: [operator, key of its name] */
export const operatorsOf = field => (FIELDS[field].kind ? IDS : OPERATORS[FIELDS[field].type]);
export const hasNoValue = ({ operator }) => operator === "IS" || operator === "IS NOT";
export const newRule = (field = "tags.id") => ({ field, operator: operatorsOf(field)[0][0], values: [], value: "" });

function readValue(type, value) {
  if (type === "minutes") return String(Number(value) / 60);
  if (type === "days") return /^\$NOW-(\d+)d$/.exec(value)?.[1];
  return value;
}

/**
 * Reads the `queryFilter` of the server: { rules, any }. With `any` one matching rule is enough.
 * Gives null for a filter that this form cannot show, such as one with brackets.
 */
export function readRules(queryFilter) {
  const parts = queryFilter?.parts ?? [];
  const joins = new Set(parts.slice(1).map(part => part.logicalOperator ?? "AND"));
  if (joins.size > 1) return null;
  const rules = parts.map(({ attributeName, relationalOperator, value, leftParenthesis, rightParenthesis }) => {
    const field = FIELDS[attributeName];
    if (!field || leftParenthesis || rightParenthesis || !operatorsOf(attributeName).some(([operator]) => operator === relationalOperator)) return null;
    const rule = { field: attributeName, operator: relationalOperator, values: [], value: "" };
    if (hasNoValue(rule)) return rule;
    if (field.kind) return { ...rule, values: [value].flat().filter(Boolean) };
    const text = readValue(field.type, value);
    return text === undefined ? null : { ...rule, value: text };
  });
  return rules.includes(null) ? null : { rules, any: joins.has("OR") };
}

function writeRule(rule) {
  const { field, operator, values, value } = rule;
  const { kind, type } = FIELDS[field];
  if (hasNoValue(rule)) return `${field} ${operator} NULL`;
  if (kind) return values.length > 0 ? `${field} ${operator} [${values.map(id => `"${id}"`).join(",")}]` : null;
  if (type === "date") return /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${field} ${operator} "${value}"` : null;
  const number = value.trim() ? parseQuantity(value) : null;
  if (number === null) return null;
  if (type === "minutes") return `${field} ${operator} ${Math.round(number * 60)}`;
  if (type === "days") return `${field} ${operator} $NOW-${Math.round(number)}d`;
  return `${field} ${operator} ${number}`;
}

/** The text for the server. Rules without a value do not count. */
export const writeRules = ({ rules, any }) => rules.map(writeRule).filter(Boolean).join(any ? " OR " : " AND ");
