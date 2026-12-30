import { expect, test } from "vitest";
import { formatNumber, ingredientParts } from "./quantity.js";

const amount = (quantity, unit, scale = 1, locale = "en-US") => ingredientParts({ quantity, unit }, scale, locale).amount;
const spoon = { name: "tablespoon", pluralName: "tablespoons", abbreviation: "tbsp", pluralAbbreviation: "tbsps", fraction: true };
const onion = { name: "diced onion", pluralName: "diced onions" };
const text = (ingredient, scale = 1, locale = "en-US") => {
  const { amount, name, note } = ingredientParts(ingredient, scale, locale);
  return [amount, name, note].filter(Boolean).join(" ");
};

test("formats numbers with the separator of the language", () => {
  expect(formatNumber(4.5, "pl-PL")).toBe("4,5");
  expect(formatNumber(null, "pl-PL")).toBe("");
});

test.each([
  [1.5, 1, "1 1/2"],
  [1, 1 / 3, "1/3"],
  [0.75, 1, "3/4"],
  [3, 1, "3"],
  [2, 1.5, "3"],
  [0.999, 1, "1"],
  [0.05, 1, "< 1/10"],
])("writes %j scaled by %j as %j", (quantity, scale, expected) => expect(amount(quantity, null, scale)).toBe(expected));

test("writes decimals when the unit does not use fractions", () => {
  const kg = { name: "kg", fraction: false };
  expect(amount(1, kg, 1.5, "pl-PL")).toBe("1,5 kg");
  expect(amount(1 / 3, kg)).toBe("0.333 kg");
  expect(amount(0.0001, kg)).toBe("< 0.001 kg");
});

// The cases come from the tests of the old frontend
test.each([
  [{ quantity: 2, unit: { ...spoon, useAbbreviation: true }, food: onion }, "2 tbsps diced onion"],
  [{ quantity: 2, unit: spoon, food: onion }, "2 tablespoons diced onion"],
  [{ quantity: 1, unit: { ...spoon, useAbbreviation: true }, food: onion }, "1 tbsp diced onion"],
  [{ quantity: 0.5, unit: spoon, food: onion }, "1/2 tablespoon diced onion"],
  [{ quantity: 2, food: onion }, "2 diced onions"],
  [{ quantity: 0, unit: spoon, food: onion }, "diced onions"],
])("chooses the plural forms in English", (ingredient, expected) => expect(text(ingredient)).toBe(expected));

test("Polish uses the plural food also after a unit", () => {
  const ingredient = { quantity: 1, unit: { name: "łyżka", pluralName: "łyżki", fraction: true }, food: { name: "malina", pluralName: "maliny" } };
  expect(text(ingredient, 1, "pl-PL")).toBe("1 łyżka malina");
  expect(text(ingredient, 2, "pl-PL")).toBe("2 łyżki maliny");
});

test("a linked recipe gives the name", () =>
  expect(text({ quantity: 1, referencedRecipe: { name: "Curry Paste" }, note: "fresh" })).toBe("1 Curry Paste fresh"));
