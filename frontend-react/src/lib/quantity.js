const MAX_DENOMINATOR = 10;

/** "4,5". Returns "" when there is no value. */
export const formatNumber = (value, locale) =>
  value ? new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value) : "";

/** The closest fraction that people use in a kitchen, as [whole, numerator, denominator]. */
function toFraction(value) {
  let best = [Math.round(value), 1];
  for (let denominator = 2; denominator <= MAX_DENOMINATOR; denominator++) {
    const numerator = Math.round(value * denominator);
    if (Math.abs(value - numerator / denominator) < Math.abs(value - best[0] / best[1]) - 1e-9) best = [numerator, denominator];
  }
  const [numerator, denominator] = best;
  return [Math.floor(numerator / denominator), numerator % denominator, denominator];
}

/** "1 1/2", or "1,5" when the unit does not use fractions */
function formatQuantity(quantity, unit, locale) {
  if (unit && !unit.fraction) {
    if (quantity < 0.001) return `< ${new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format(0.001)}`;
    return new Intl.NumberFormat(locale, { maximumSignificantDigits: 3, useGrouping: false }).format(quantity);
  }
  if (quantity < 1 / MAX_DENOMINATOR) return `< 1/${MAX_DENOMINATOR}`;
  const [whole, numerator, denominator] = toFraction(quantity);
  return [whole || "", numerator ? `${numerator}/${denominator}` : ""].filter(Boolean).join(" ");
}

function unitName(unit, plural) {
  const short = unit.useAbbreviation && ((plural && unit.pluralAbbreviation) || unit.abbreviation);
  return short || (plural && unit.pluralName) || unit.name;
}

/** Polish says "300 g truskawek" with the plural name, English "1 cup onion". The rules come from Mealie. */
function isPluralFood(quantity, unit, locale) {
  if (quantity === 0) return true;
  return quantity > 1 && (locale === "pl-PL" || !unit);
}

export const foodName = (food, plural) => (plural && food?.pluralName) || food?.name || "";

/**
 * The parts of an ingredient or of a shopping item for the given scale:
 * { amount: "300 g", name: "mąka", note: "przesiana", plural }. Missing parts are "".
 */
export function ingredientParts({ quantity, unit, food, note, referencedRecipe }, scale, locale) {
  const scaled = (Number(quantity) || 0) * scale;
  const plural = isPluralFood(scaled, unit, locale);
  return {
    amount: scaled ? [formatQuantity(scaled, unit, locale), unit ? unitName(unit, scaled > 1) : ""].filter(Boolean).join(" ") : "",
    name: referencedRecipe?.name || foodName(food, plural),
    note: note ?? "",
    plural,
  };
}
