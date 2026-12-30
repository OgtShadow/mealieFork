import { expect, test } from "vitest";
import { nextDays } from "./days.js";

test("continues into the next year, also late in the evening", () => {
  expect(nextDays(3, new Date(2026, 11, 30, 23, 59))).toEqual(["2026-12-30", "2026-12-31", "2027-01-01"]);
});
