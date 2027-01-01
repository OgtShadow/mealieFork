const byPosition = (a, b) => (a.position ?? 0) - (b.position ?? 0) || (a.createdAt ?? "").localeCompare(b.createdAt ?? "");
const byChange = (a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");

/**
 * Sorts the items for the shop: { groups: [{ label, items }], inCart }.
 * The labels keep the order that people set for the list, and the items without a label go last.
 * `labelOf` gives the label of an item, or the user's own category.
 */
export function arrangeItems(items, labelSettings = [], labelOf = item => item.label) {
  const order = new Map(labelSettings.map(({ labelId, position }) => [labelId, position]));
  const waiting = items.filter(item => !item.checked).toSorted(byPosition);
  const labels = new Map(waiting.map(item => [item, labelOf(item) ?? null]));
  const groups = [...Map.groupBy(waiting, item => labels.get(item)?.id ?? null)]
    .map(([id, group]) => ({ label: id && labels.get(group[0]), items: group }))
    .toSorted((a, b) => !a.label - !b.label || (order.get(a.label?.id) ?? Infinity) - (order.get(b.label?.id) ?? Infinity) || 0);
  return { groups, inCart: items.filter(item => item.checked).toSorted(byChange) };
}

/** The new positions for items in the order of the array: [{ item, position }], only where one changes. */
export function moveItems(items) {
  // Use the same places again, so the items stay in order with the ones that were added in the meantime
  const places = items.map(item => item.position ?? 0).toSorted((a, b) => a - b);
  let last = -1;
  return items
    .map((item, index) => ({ item, position: last = Math.max(places[index], last + 1) }))
    .filter(({ item, position }) => item.position !== position);
}

/** Lower case and without accents, so "zolty" finds "Żółty". */
export const simplify = text => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ł", "l");

/** True when the text has every word that people look for. */
export function matches(text, search) {
  const simple = simplify(text);
  return simplify(search).split(/\s+/).every(word => simple.includes(word));
}

/** The groups from arrangeItems as text. `print` gives the text of one item, `other` names the items without a label. */
export function listAsText(groups, { markdown, other, print }) {
  const heading = (label) => {
    // One heading over everything would say nothing
    if (groups.length === 1 && !label) return [];
    const name = label?.name ?? other;
    return [markdown ? `# ${name}` : `[${name}]`];
  };
  return groups
    .map(({ label, items }) => [...heading(label), ...items.map(item => (markdown ? `- [ ] ${print(item)}` : print(item)))].join("\n"))
    .join("\n\n");
}

/**
 * The recipes that are used inside a recipe, at any depth: [{ recipeId, scale }]. The server puts their
 * ingredients on a list under their own ids, with the same scale as here.
 */
export function innerRecipes(ingredients = [], scale = 1) {
  return ingredients.filter(({ referencedRecipe }) => referencedRecipe).flatMap(({ quantity, referencedRecipe }) => {
    const innerScale = (quantity || 1) * scale;
    return [{ recipeId: referencedRecipe.id, scale: innerScale }, ...innerRecipes(referencedRecipe.recipeIngredient, innerScale)];
  });
}

/** The list to open: the one used last on this device, then the user's own, then any. */
export const chooseList = (lists, lastId, userId) =>
  lists.find(list => list.id === lastId) ?? lists.find(list => list.userId === userId) ?? lists[0];

/** Reads "2", "1,5", "1/2" or "1 1/2". Gives 0 for an empty text and null for anything else. */
export function parseQuantity(text) {
  const clean = text.trim().replace(",", ".");
  if (!clean) return 0;
  const [, whole, numerator, denominator] = /^(?:(\d+)\s+)?(\d+)\/(\d+)$/.exec(clean) ?? [];
  if (denominator) return Number(denominator) ? Number(whole ?? 0) + numerator / denominator : null;
  return /^\d*\.?\d+$/.test(clean) ? Number(clean) : null;
}
