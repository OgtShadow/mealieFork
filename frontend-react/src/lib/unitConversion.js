import { CUSTOMARY_SYSTEMS, STANDARDIZED_UNITS, UNIT_SYSTEMS } from "./unitSystems.js";

// How far a rounded amount may be from the exact one. It is a share, because 5 g matters
// for yeast but not for flour. Spoons and cups are less exact, so fractions get more room.
const DECIMAL_TOLERANCE = 0.025;
const FRACTION_TOLERANCE = 0.05;
const DENOMINATORS = [1, 2, 3, 4, 8];

/** The unit's own system and size, or null when the amount cannot be converted. */
function standardOf({ quantity, unit }) {
  if (!quantity || !unit?.standardUnit || !unit.standardQuantity) return null;
  // The server accepts any text here
  return Object.hasOwn(STANDARDIZED_UNITS, unit.standardUnit) ? STANDARDIZED_UNITS[unit.standardUnit] : null;
}

export const canConvert = ingredient => standardOf(ingredient) !== null;

/** 56.699 gives 56 and 1133.98 gives 1150: a multiple of 1, 2 or 5 at any power of ten. */
function roundDecimal(value) {
  const target = value * DECIMAL_TOLERANCE * 2;
  const power = 10 ** Math.floor(Math.log10(target));
  const step = power * [5, 2, 1].find(size => target / power >= size || size === 1);
  return Math.round(value / step) * step;
}

/** The simplest close fraction, or null: no kitchen fraction is close to 0.42 of a cup. */
function roundFraction(value) {
  for (const denominator of DENOMINATORS) {
    const rounded = Math.round(value * denominator) / denominator;
    if (rounded > 0 && Math.abs(rounded - value) <= value * FRACTION_TOLERANCE) return rounded;
  }
  return null;
}

/** The closest eighth. A trace stays as it is, because 0 would hide the amount. */
const closestEighth = value => Math.round(value * 8) / 8 || value;

/** Selects the unit to show for an amount in grams or millilitres, and rounds the amount for it. */
function fit(units, size) {
  const index = Math.max(units.findLastIndex(({ base, takeover }) => size >= base * takeover), 0);
  const unit = units[index];
  const value = size / unit.base;
  if (!unit.fraction) return { unit, quantity: roundDecimal(value) };

  const rounded = roundFraction(value);
  // 100 ml is 7 tablespoons, not 3/8 of a cup
  if (rounded === null && value < 1 && index > 0) {
    const smaller = units[index - 1];
    const amount = size / smaller.base;
    return { unit: smaller, quantity: roundFraction(amount) ?? closestEighth(amount) };
  }
  return { unit, quantity: rounded ?? closestEighth(value) };
}

/**
 * The ingredient in another system ("metric" or "us"), only to show it. `nameOf` gives the name
 * of a unit, such as "cup". Volume never becomes weight, because that depends on the food.
 *
 * The unit and the rounding come from the scaled amount, but the quantity that comes back is for
 * scale 1, like in every ingredient. Without a conversion the same object comes back.
 */
export function convertIngredient(ingredient, system, scale, nameOf) {
  const standard = standardOf(ingredient);
  if (!standard || !Object.hasOwn(UNIT_SYSTEMS, system)) return ingredient;
  // "1 pint" stays "1 pint" for somebody who wants cups
  if (standard.customary === CUSTOMARY_SYSTEMS.includes(system)) return ingredient;

  const size = ingredient.quantity * ingredient.unit.standardQuantity * standard.base * scale;
  const { unit, quantity } = fit(UNIT_SYSTEMS[system][standard.dimension], size);
  return { ...ingredient, quantity: quantity / scale, unit: { name: nameOf(unit.unit), fraction: unit.fraction } };
}
