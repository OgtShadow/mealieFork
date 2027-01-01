import { addDays } from "./days.js";

/**
 * An entry belongs to one day, or to a whole week when it has an `endDate`, always 6 days later.
 * The server keeps a separate order for each day and for each week.
 */
const isIn = (entry, { date, endDate }) => entry.date === date && !entry.endDate === !endDate;
const byPosition = (a, b) => a.position - b.position;

export const ENTRY_TYPES = ["breakfast", "lunch", "dinner", "side", "snack", "drink", "dessert"];

export const weekPlace = start => ({ date: start, endDate: addDays(start, 6) });
export const dayPlace = date => ({ date, endDate: null });

/** The entries of one day or week, in order. */
export const entriesIn = (entries, place) => entries.filter(entry => isIn(entry, place)).toSorted(byPosition);

/** The entries for a whole week that has at least one of the days from `start` to `end`. */
export const weekEntries = (entries, start, end) =>
  entries.filter(({ date, endDate }) => endDate && date <= end && start <= endDate)
    .toSorted((a, b) => a.date.localeCompare(b.date) || byPosition(a, b));

/**
 * Moves an entry to a place and an index in it. Gives the changed `entries` for the screen and the `days`
 * for the server, or null when nothing changes.
 */
export function moveEntry(entries, id, place, index) {
  const entry = entries.find(item => item.id === id);
  if (!entry) return null;
  const from = { date: entry.date, endDate: entry.endDate };
  const inside = isIn(entry, place);
  const before = entriesIn(entries, place);
  if (inside && (index < 0 || index >= before.length || before[index].id === id)) return null;
  const target = before.filter(item => item !== entry).toSpliced(index, 0, entry);
  const source = inside ? [] : entriesIn(entries, from).filter(item => item !== entry);
  const changed = new Map([
    ...source.map((item, position) => [item.id, { ...item, position }]),
    ...target.map((item, position) => [item.id, { ...item, ...place, position }]),
  ]);
  const toDay = (where, items) => ({ ...where, entryIds: items.map(item => item.id) });
  return {
    entries: entries.map(item => changed.get(item.id) ?? item),
    days: [toDay(place, target), ...(inside ? [] : [toDay(from, source)])],
  };
}

/** The recipes of the entries: [{ recipe, scale }]. A recipe planned many times is here once, with the sum. */
export const plannedRecipes = entries =>
  [...Map.groupBy(entries.filter(entry => entry.recipe), entry => entry.recipe.id).values()]
    .map(group => ({ recipe: group[0].recipe, scale: group.reduce((sum, entry) => sum + (entry.recipeScale ?? 1), 0) }));
