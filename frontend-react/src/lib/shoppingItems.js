const byPosition = (a, b) => (a.position ?? 0) - (b.position ?? 0) || (a.createdAt ?? "").localeCompare(b.createdAt ?? "");
const byChange = (a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");

/**
 * Sorts the items for the shop: { groups: [{ label, items }], inCart }.
 * The labels keep the order that people set for the list, and the items without a label go last.
 */
export function arrangeItems(items, labelSettings = []) {
  const order = new Map(labelSettings.map(({ labelId, position }) => [labelId, position]));
  const waiting = items.filter(item => !item.checked).toSorted(byPosition);
  const groups = [...Map.groupBy(waiting, item => item.label?.id ?? null)]
    .map(([id, group]) => ({ label: id && group[0].label, items: group }))
    .toSorted((a, b) => !a.label - !b.label || (order.get(a.label?.id) ?? Infinity) - (order.get(b.label?.id) ?? Infinity) || 0);
  return { groups, inCart: items.filter(item => item.checked).toSorted(byChange) };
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
