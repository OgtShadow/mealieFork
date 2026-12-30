import { expect, test } from "vitest";
import { dayPlace, entriesIn, moveEntry, plannedRecipes, weekEntries, weekPlace } from "./mealPlan.js";

const [monday, tuesday, week] = [dayPlace("2026-12-28"), dayPlace("2026-12-29"), weekPlace("2026-12-28")];
const entries = [
  { id: 1, ...monday, position: 0 }, { id: 2, ...monday, position: 1 },
  { id: 3, ...tuesday, position: 0 }, { id: 4, ...week, position: 0 },
];
const ids = (list, place) => entriesIn(list, place).map(({ id }) => id);

test("a week entry is not an entry of its first day", () => {
  expect([monday, tuesday, week].map(place => ids(entries, place))).toEqual([[1, 2], [3], [4]]);
  const found = (start, end) => weekEntries(entries, start, end).map(({ id }) => id);
  expect([found("2027-01-03", "2027-01-06"), found("2027-01-04", "2027-01-06")]).toEqual([[4], []]);
});

test("changes the order in one day", () => {
  const moved = moveEntry(entries, 2, monday, 0);
  expect(moved.days).toEqual([{ ...monday, entryIds: [2, 1] }]);
  expect(ids(moved.entries, monday)).toEqual([2, 1]);
});

test("moves to another day and sends both days", () => {
  const moved = moveEntry(entries, 1, tuesday, 1);
  expect(moved.days).toEqual([{ ...tuesday, entryIds: [3, 1] }, { ...monday, entryIds: [2] }]);
  expect([ids(moved.entries, monday), ids(moved.entries, tuesday)]).toEqual([[2], [3, 1]]);
});

test("moves from the week to a day", () => {
  const moved = moveEntry(entries, 4, monday, 0);
  expect(moved.days).toEqual([{ ...monday, entryIds: [4, 1, 2] }, { ...week, entryIds: [] }]);
  expect(moved.entries.find(({ id }) => id === 4)).toMatchObject({ date: monday.date, endDate: null });
});

test("a move that changes nothing is not sent", () => {
  expect([moveEntry(entries, 1, monday, 0), moveEntry(entries, 1, monday, -1), moveEntry(entries, 2, monday, 2), moveEntry(entries, 9, monday, 0)])
    .toEqual([null, null, null, null]);
});

test("sums the scales of a recipe that is planned many times", () => {
  const soup = { id: "soup" };
  expect(plannedRecipes([{ recipe: soup, recipeScale: 1.5 }, { recipe: null, title: "Pizza" }, { recipe: soup }])).toEqual([{ recipe: soup, scale: 2.5 }]);
});
