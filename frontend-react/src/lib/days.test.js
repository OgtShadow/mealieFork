import { expect, test } from "vitest";
import { addDays, isDay, nextDays, weekStart } from "./days.js";

test("continues into the next year, also late in the evening", () => {
  expect(nextDays(3, new Date(2026, 11, 30, 23, 59))).toEqual(["2026-12-30", "2026-12-31", "2027-01-01"]);
});

test("counts days over a change of the clock", () => {
  expect(addDays("2026-03-28", 2)).toBe("2026-03-30");
  expect(addDays("2026-10-26", -2)).toBe("2026-10-24");
});

test.each([["2026-12-30", 1, "2026-12-28"], ["2026-12-30", 0, "2026-12-27"], ["2026-12-27", 1, "2026-12-21"], ["2026-12-28", 1, "2026-12-28"], ["2027-01-01", 6, "2026-12-26"]])(
  "the week with %s, from day %i, starts on %s", (day, firstDay, expected) => expect(weekStart(day, firstDay)).toBe(expected));

test.each([["2026-12-30", true], ["2026-02-30", false], ["30.12.2026", false], ["", false], [null, false]])(
  "%j is a day: %s", (text, expected) => expect(isDay(text)).toBe(expected));
