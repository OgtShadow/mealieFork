/** Scales a quantity and formats it for the given language. Returns "" when there is no quantity. */
export function formatQuantity(quantity, scale, locale) {
  if (!quantity) return "";
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(quantity * scale);
}

/** The food and the note of an ingredient or a shopping item: "papryka czerwona" */
export const ingredientName = ({ food, note }) => [food?.name, note].filter(Boolean).join(" ");

/** "300 g", "2" or "" */
export const ingredientAmount = ({ quantity, unit }, scale, locale) =>
  [formatQuantity(quantity, scale, locale), quantity ? unit?.name : ""].filter(Boolean).join(" ");

/** "300 g mąka", "2 jajka", "sól" */
export const ingredientText = (ingredient, scale, locale) =>
  [ingredientAmount(ingredient, scale, locale), ingredientName(ingredient)].filter(Boolean).join(" ");
