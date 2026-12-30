import { expect, test } from "vitest";
import { entriesOn, nextDays } from "./days.js";

test("continues into the next year, also late in the evening", () => {
  expect(nextDays(3, new Date(2026, 11, 30, 23, 59))).toEqual(["2026-12-30", "2026-12-31", "2027-01-01"]);
});

test("an entry covers all its days", () => {
  const entries = [{ id: 1, date: "2026-12-30", endDate: "2027-01-01" }, { id: 2, date: "2026-12-31", endDate: null }];
  const ids = day => entriesOn(entries, day).map(({ id }) => id);
  expect(["2026-12-29", "2026-12-31", "2027-01-01", "2027-01-02"].map(ids)).toEqual([[], [1, 2], [1], []]);
});
