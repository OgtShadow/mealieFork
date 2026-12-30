import { expect, test } from "vitest";
import { recipeTime } from "./duration.js";

test.each([
  [5400, null, "1 hour 30 minutes"],
  [10800, "plus overnight", "3 hours plus overnight"],
  [93600, " ", "1 day 2 hours"],
  [null, "overnight", "overnight"],
  [0, null, ""],
])("shows %j seconds and the text %j as %j", (seconds, text, expected) => expect(recipeTime(seconds, text, "en-US")).toBe(expected));

test("uses the language of the app and a short form for cards", () => {
  expect(recipeTime(5400, null, "pl-PL")).toBe("1 godzina 30 minut");
  expect(recipeTime(1500, null, "pl-PL", "short")).toBe("25 min");
});
