import { expect, test } from "vitest";
import { pluralIndex } from "./plural.js";

test.each([[0, 0], [1, 1], [2, 2], [4, 2], [5, 3], [12, 3], [14, 3], [21, 3], [22, 2], [112, 3]])(
  "our four Polish forms: %i uses form %i",
  (count, form) => expect(pluralIndex(count, 4)).toBe(form),
);

test("Mealie's messages keep the default rule", () => {
  expect([0, 1, 2, 5].map(count => pluralIndex(count, 3))).toEqual([0, 1, 2, 2]);
  expect([0, 1, 2].map(count => pluralIndex(count, 2))).toEqual([1, 0, 1]);
});
