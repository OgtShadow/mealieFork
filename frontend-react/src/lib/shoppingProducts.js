import { findDepartment, readWords, sameWord, UNITS } from "./shoppingCategories.js";
import { parseQuantity, simplify } from "./shoppingItems.js";

const NUMBER = String.raw`\d+\s+\d+/\d+|\d+/\d+|\d+(?:[.,]\d+)?`;
const FIRST = new RegExp(String.raw`^(${NUMBER})(\s*)(\p{L}+)?\.?\s+(.+)$`, "u");
const LAST = new RegExp(String.raw`^(.+?)\s+x?\s*(${NUMBER})(\s*)(\p{L}+)?\.?$`, "u");
const PERCENT = /(?:^|\s)(\d+(?:[.,]\d+)?\s?%)/;
/** These only count, so they are no unit. */
const PIECES = /^(x|szt|sztuk.*|pcs|pieces?)$/;
const PACKS = /^(litr|gram|kilo|opak|paczk|paczek|butel|kartonik|zgrzew|liter|litre|packs?$|bottle)/;
/** A larger number at the end is a part of the name: "mąka 450". */
const MOST_PIECES = 50;

/** { piece } for "szt", { unit } for a unit of Mealie, {} for any other unit, and null for a word that is no unit. */
function readUnit(word, units) {
  const simple = simplify(word);
  if (PIECES.test(simple)) return { piece: true };
  const unit = units.find(({ name, pluralName, abbreviation, pluralAbbreviation, aliases = [] }) =>
    [name, pluralName, abbreviation, pluralAbbreviation, ...aliases.map(alias => alias.name)].some(text => text && simplify(text).replace(/\.$/, "") === simple));
  if (unit) return { unit };
  return UNITS.has(simple) || PACKS.test(simple) ? {} : null;
}

/**
 * Takes the amount out of what people write: "2 kg ziemniaków" is { name: "ziemniaków", quantity: 2, unit }.
 * What does not fit in the quantity goes to the note, such as "3,2%" or a unit that Mealie does not have.
 */
export function readProduct(text, units = []) {
  const clean = text.trim().replace(/\s+/g, " ");
  const percent = PERCENT.exec(clean)?.[1] ?? "";
  const rest = clean.replace(PERCENT, "").trim();
  const result = (name, amount, word) => {
    const quantity = parseQuantity(amount);
    const found = word ? readUnit(word, units) : { piece: true };
    if (!quantity || !found) return null;
    if (found.piece || found.unit) return { name, quantity, unit: found.unit ?? null, note: percent };
    return { name, quantity: 0, unit: null, note: [`${amount} ${word}`, percent].filter(Boolean).join(", ") };
  };

  const [, amount, space, word, name] = FIRST.exec(rest) ?? [];
  if (name) {
    const whole = word && result(name, amount, word);
    if (whole) return whole;
    // "2 duże pizze" has no unit, but "7up puszka" is a name
    if (!word) return result(name, amount);
    if (space) return result(`${word} ${name}`, amount);
  }
  const [, lastName, lastAmount, , lastWord] = LAST.exec(rest) ?? [];
  if (lastName && (lastWord || parseQuantity(lastAmount) <= MOST_PIECES)) {
    const whole = result(lastName, lastAmount, lastWord);
    if (whole) return whole;
  }
  return { name: rest || clean, quantity: 0, unit: null, note: rest ? percent : "" };
}

/** The food with this name, also in another form: "ziemniaków" finds "ziemniak". Every word must fit, so "mleko" is not "mleko kokosowe". */
export function findFood(name, foods) {
  const words = readWords(name);
  if (words.length === 0) return undefined;
  const fits = same => food => [food.name, food.pluralName, ...(food.aliases ?? []).map(alias => alias.name)].filter(Boolean).some((text) => {
    const other = readWords(text);
    return other.length === words.length && words.every((word, index) => same(word, other[index]));
  });
  return foods.find(fits((a, b) => a.raw === b.raw)) ?? foods.find(fits((a, b) => a.simple === b.simple)) ?? foods.find(fits(sameWord));
}

/** The label that most foods of the same department have, or null. */
export function guessLabelId(name, foods, language) {
  const department = findDepartment(name, language)?.department;
  if (!department) return null;
  const labelIds = foods.filter(food => food.labelId && findDepartment(food.name, language)?.department === department).map(food => food.labelId);
  const groups = [...Map.groupBy(labelIds, id => id)].toSorted(([, a], [, b]) => b.length - a.length);
  return groups[0]?.[0] ?? null;
}
