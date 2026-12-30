import { locale } from "../../i18n/i18n.js";
import { ingredientParts } from "../../lib/quantity.js";

/** "mąka przesiana", or "300 g mąka przesiana" with the amount */
export function itemText(item, withAmount = false) {
  const { amount, name, note } = ingredientParts(item, 1, locale);
  return [withAmount && amount, name, note].filter(Boolean).join(" ");
}
