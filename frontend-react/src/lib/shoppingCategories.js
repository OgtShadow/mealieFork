import { DEPARTMENTS } from "./departments.js";
import { simplify } from "./shoppingItems.js";

/** Amounts say nothing about the product. */
export const UNITS = new Set("kg dag dkg g mg l ml szt sztuk sztuka sztuki opak lb lbs oz pcs x".split(" "));
/** What comes after these words only describes the product: a knife for butter is not dairy. */
const LINKS = { pl: "do dla na z ze w we bez od po przy pod".split(" "), en: "for with without in from to".split(" ") };
/** "jabłkowy" alone is not an apple, it is the taste of something else. */
const ADJECTIVE = /^ow(?:[yaei]|ego|ej|emu|ym|ymi|ych)$/;
/** Word endings that change with the case and number. Only endings from the same row belong to one word. */
const ENDINGS = ["|a|ą|e|ę|i|y|o|u|ów|om|ami|ach|em|owi|ie|ia|ię|ii|s|es", "ka|ki|ke|kę|ką|ko|ku|ek|ków|kom|kami|kach|kiem"].map(row => new Set(row.split("|")));

export const readWords = text => (text.normalize("NFC").toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [])
  .filter(word => !UNITS.has(word))
  .map(raw => ({ raw, simple: simplify(raw) }));
const join = (words, form) => words.map(word => word[form]).join(" ");

/** The product without its amount: "2 kg Ziemniaków" gives "ziemniaków". Use it as the phrase of a rule. */
export const phraseOf = text => join(readWords(text), "raw");

/** What the item is, without the amount and the note of a recipe ingredient */
export const productName = item => item.food?.name ?? item.note ?? "";

/**
 * One row for each product that the app knows: { key, name, item, ruleId, onlyRule }, by name. The same product can be a food, on
 * a list, in a correction and in the `catalog`, and then the food gives the name. `ruleId` is the saved correction of exactly this product,
 * and `onlyRule` means that the app knows the product only from a correction.
 */
export function listProducts({ foods = [], items = [], rules = [], catalog = [] }, locale) {
  const products = new Map();
  const add = (item, name = phraseOf(productName(item))) => {
    const key = simplify(phraseOf(productName(item)));
    if (key && !products.has(key)) products.set(key, { key, name, item });
  };
  foods.forEach(food => add({ food }, food.name));
  items.forEach(item => add(item, item.food?.name));
  const own = [...products.values()].map(({ name }) => readWords(name));
  const isOwn = name => own.some(words => words.length === name.length && name.every(word => words.some(other => sameWord(word, other))));
  // People may have the same product in another form, such as "ziemniaki" and "ziemniak"
  catalog.forEach(({ name, plural }) => {
    if (!products.has(simplify(phraseOf(plural ?? ""))) && !isOwn(readWords(name))) add({ note: name }, name);
  });
  const others = new Set(products.keys());
  rules.forEach(({ phrase }) => add({ note: phrase }));
  rules.forEach(({ id, phrase }) => {
    const product = products.get(simplify(phraseOf(phrase)));
    if (product) Object.assign(product, { ruleId: id, onlyRule: !others.has(product.key) });
  });
  return [...products.values()].toSorted((a, b) => a.name.localeCompare(b.name, locale));
}

/** The rules with the waiting corrections from the queue on top. */
export function applyRules(rules, queue) {
  const waiting = queue.filter(({ type }) => type === "rule").map(({ changes }) => changes);
  const changed = new Set(waiting.map(({ phrase }) => simplify(phrase)));
  return [...waiting, ...rules.filter(({ phrase }) => !changed.has(simplify(phrase)))];
}

/** True for two forms of one word, such as "bułka" and "bułek". When unsure it says no. */
export function sameWord({ raw: a, simple }, { raw: b, simple: other }) {
  if (simple === other) return true;
  let common = 0;
  while (common < a.length && a[common] === b[common]) common += 1;
  // The letter k belongs to both rows of endings, so try one letter less too
  return [common, common - 1].some(length => length >= 3 && ENDINGS.some(row => row.has(a.slice(length)) && row.has(b.slice(length))));
}

function fitsPattern({ text, open, named, strict }, { raw, simple }) {
  const word = strict ? raw : simple;
  if (!open) return word === text;
  return word.startsWith(text) && (named || !ADJECTIVE.test(word.slice(text.length)));
}

/**
 * Where a phrase is among the words: { size, place, length }, or null. Every word of the phrase must be there, in any order.
 * The name of a product is before the first link word, so a phrase that is only behind it does not count.
 */
function locate(phrase, words, language, fits) {
  const places = phrase.map(part => words.findIndex(word => fits(part, word)));
  if (!phrase.length || places.includes(-1)) return null;
  const link = words.findIndex(({ raw }) => LINKS[language].includes(raw));
  const first = Math.min(...places);
  if (link !== -1 && first > link) return null;
  // The product comes first in Polish ("sok pomarańczowy") and last in English ("orange juice")
  const place = language === "en" ? words.length - 1 - Math.max(...places) : first;
  return { size: phrase.length, place, length: phrase.reduce((sum, part) => sum + (part.text ?? part.raw).length, 0) };
}

/** More words say more about the product, then the word nearest to its name, then the longer one. */
const compare = (a, b) => b.size - a.size || a.place - b.place || b.length - a.length;

const readPhrases = list => list.split(",").map(phrase => phrase.trim().split(/\s+/).map((word, _, all) => {
  const [, mark, name, star] = /^(!?)(.*?)(\*?)$/.exec(word);
  return { text: mark ? name : simplify(name), strict: !!mark, open: !!star, named: all.length > 1 };
}));

const dictionaries = new Map();
function readDictionary(language) {
  if (!dictionaries.has(language)) {
    dictionaries.set(language, Object.entries(DEPARTMENTS[language]).flatMap(([department, list]) =>
      readPhrases(list).map(phrase => ({ department, phrase }))));
  }
  return dictionaries.get(language);
}

function searchDictionary(words, language) {
  return readDictionary(language)
    .map(({ department, phrase }) => ({ department, ...locate(phrase, words, language, fitsPattern) }))
    .filter(({ size }) => size)
    .toSorted(compare)[0];
}

const known = new Map();
/** The department of a product: { department, size, place, length }, or undefined when it is not certain. */
export function findDepartment(text, language) {
  // A list asks for the same products again and again
  const key = `${language}:${text}`;
  if (!known.has(key)) known.set(key, searchDepartment(text, language));
  return known.get(key);
}

function searchDepartment(text, language) {
  const words = readWords(text);
  const own = language === "en" ? "en" : "pl";
  const found = searchDictionary(words, own);
  if (found) return found;
  const other = searchDictionary(words, own === "pl" ? "en" : "pl");
  // People mix languages, but "pasta do butów" is no pasta: the other language must explain every word
  return other?.size === words.length ? other : undefined;
}

const sameProduct = (phrase, words) => join(readWords(phrase), "simple") === join(words, "simple");

/** What the AI said about exactly this product: { id, phrase, categoryId, name }, or undefined. */
const findGuess = (item, guesses = []) => {
  const words = readWords(productName(item));
  return words.length > 0 ? guesses.find(({ phrase }) => sameProduct(phrase, words)) : undefined;
};

/**
 * The category of a shopping item in the set of one person, or null. The AI has the last word, so a better dictionary wins with it.
 * `categories`: [{ id, department, labelId }], `rules`: [{ phrase, categoryId }] made from the corrections of that person,
 * `guesses`: [{ phrase, categoryId }] from the AI.
 */
export function chooseCategory(item, set, language) {
  const known = chooseKnown(item, set, language);
  if (known) return known;
  const categoryId = findGuess(item, set.guesses)?.categoryId;
  return set.categories.find(({ id }) => id === categoryId) ?? null;
}

/** The guesses of the AI that wait for a decision of this person, one for each product: [{ guess, item, category }]. */
export function findProposals(items, set, language) {
  const proposals = new Map();
  for (const item of items) {
    const guess = findGuess(item, set.guesses);
    const category = guess && set.categories.find(({ id }) => id === guess.categoryId);
    if (category && !proposals.has(guess.id) && !chooseKnown(item, set, language)) proposals.set(guess.id, { guess, item, category });
  }
  return [...proposals.values()];
}

/** The products that nobody can place and that the AI has not seen: their phrases, each of them once. */
export function findUnknown(items, set, language) {
  const unknown = items.filter(item => !findGuess(item, set.guesses) && !chooseKnown(item, set, language));
  return [...new Map(unknown.map(item => phraseOf(productName(item))).filter(Boolean).map(phrase => [simplify(phrase), phrase])).values()];
}

/** Without the AI: from the corrections, the labels and the dictionary. */
function chooseKnown(item, { categories, rules }, language) {
  const text = productName(item);
  const words = readWords(text);
  const byId = id => categories.find(category => category.id === id);
  const byLabel = label => label && categories.find(category => category.labelId === label.id);

  const exact = words.length > 0 && rules.find(rule => sameProduct(rule.phrase, words));
  if (exact && byId(exact.categoryId)) return byId(exact.categoryId);

  const guess = findDepartment(text, language);
  const order = language === "en" ? "en" : "pl";
  const near = rules
    .map(rule => ({ category: byId(rule.categoryId), ...locate(readWords(rule.phrase), words, order, sameWord) }))
    .filter(({ category, size }) => category && size)
    .toSorted(compare)[0];
  // A rule for "masło" must not catch "masło orzechowe", which the dictionary knows better
  if (near && !(guess && (guess.size - near.size || near.place - guess.place) > 0)) return near.category;

  return byLabel(item.food?.label)
    ?? (guess && categories.find(category => category.department === guess.department))
    ?? byLabel(item.label)
    ?? null;
}

/**
 * What to change after people edit the products of a category as text, one in a line. `products` come from listProducts,
 * each with its `category`. Gives:
 * - `added`: items that were not in the category,
 * - `removed`: all products that are no longer in the text,
 * - `homeless`: those of them that would come back on their own, so they need a `targetId`,
 * - `forget`: ids of the corrections to remove, and `remember`: [item, categoryId] pairs to save.
 */
export function editContents(text, { categoryId, targetId, products, set, language }) {
  const byKey = new Map(products.map(product => [product.key, product]));
  const lines = new Map(text.split("\n").map(line => [simplify(phraseOf(line)), line.trim()]).filter(([key]) => key));
  const isHere = product => product?.category?.id === categoryId;
  const toRule = (item, id) => ({ phrase: phraseOf(productName(item)), categoryId: id });
  const added = [...lines].filter(([key]) => !isHere(byKey.get(key))).map(([key, line]) => byKey.get(key)?.item ?? { note: line });
  const removed = products.filter(product => isHere(product) && !lines.has(product.key));
  const kept = products.filter(product => isHere(product) && lines.has(product.key));

  const gone = new Set(removed.map(({ ruleId }) => ruleId).filter(Boolean));
  const rules = [...added.map(item => toRule(item, categoryId)), ...set.rules.filter(({ id }) => !gone.has(id))];
  const staysHere = (item, nextRules) => chooseCategory(item, { ...set, rules: nextRules }, language)?.id === categoryId;
  const homeless = removed.filter(({ item, ruleId, onlyRule }) => !(onlyRule && ruleId) && staysHere(item, rules));
  const moved = targetId ? homeless.map(({ item }) => [item, targetId]) : [];
  // A correction also reaches similar products. The ones that people left in the text must not go away with it
  const nextRules = [...moved.map(([item, id]) => toRule(item, id)), ...rules];
  const strayed = kept.filter(({ item }) => !staysHere(item, nextRules)).map(({ item }) => item);

  return {
    added,
    removed,
    homeless,
    forget: removed.filter(product => product.ruleId && !homeless.includes(product)).map(({ ruleId }) => ruleId),
    remember: [...[...added, ...strayed].map(item => [item, categoryId]), ...moved],
  };
}
