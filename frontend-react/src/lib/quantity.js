/** Scales a quantity and formats it for the given language. Returns "" when there is no quantity. */
export function formatQuantity(quantity, scale, locale) {
  if (!quantity) return "";
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(quantity * scale);
}

/** "300 g mąka", "2 jajka", "sól" */
export function ingredientText(ingredient, scale, locale) {
  return [formatQuantity(ingredient.quantity, scale, locale), ingredient.unit?.name, ingredient.food?.name, ingredient.note]
    .filter(Boolean)
    .join(" ");
}
