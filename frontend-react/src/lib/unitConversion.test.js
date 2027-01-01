import { describe, expect, test } from "vitest";
import { canConvert, convertIngredient } from "./unitConversion.js";

const make = (standardUnit, quantity, standardQuantity = 1) => ({ quantity, food: { name: "flour" }, unit: { id: "1", name: "x", standardUnit, standardQuantity } });
const grams = quantity => make("gram", quantity);
const ounces = quantity => make("ounce", quantity);
const millilitres = quantity => make("milliliter", quantity);
const convert = (item, system, scale = 1) => convertIngredient(item, system, scale, name => name);
/** What people see: the scaled quantity and the unit */
const shown = (item, system, scale = 1) => {
  const { quantity, unit } = convert(item, system, scale);
  return [Number((quantity * scale).toFixed(6)), unit.name];
};

test.each([
  ["no unit", { quantity: 1, unit: null }],
  ["no quantity", grams(0)],
  ["a unit without a standard", { quantity: 1, unit: { name: "pinch" } }],
  ["a standard without its quantity", make("gram", 1, null)],
  ["an unknown standard", make("furlong", 1)],
  ["a name from the object prototype", make("constructor", 1)],
])("leaves alone: %s", (_, item) => {
  expect(canConvert(item)).toBe(false);
  expect(convert(item, "metric")).toBe(item);
});

test.each([
  [ounces(30), 860, "gram"],
  [ounces(40), 1.15, "kilogram"],
  [ounces(2), 56, "gram"],
  [ounces(4), 115, "gram"],
  [ounces(16), 460, "gram"],
  [make("fluid_ounce", 1, 1 / 6), 5, "milliliter"],
  [make("fluid_ounce", 1, 0.5), 15, "milliliter"],
  [make("cup", 1), 240, "milliliter"],
  // A fluid ounce is a volume and an ounce is a weight
  [make("fluid_ounce", 4), 120, "milliliter"],
])("metric, case %#: %j", (item, quantity, unit) => {
  expect(shown(item, "metric")).toEqual([quantity, unit]);
});

test.each([
  [millilitres(1), 0.25, "teaspoon"],
  [millilitres(60), 0.25, "cup"],
  [millilitres(250), 1, "cup"],
  [millilitres(100), 7, "tablespoon"],
  [grams(100), 3.5, "ounce"],
  [grams(1000), 2.25, "pound"],
])("US, case %#: %j", (item, quantity, unit) => {
  expect(shown(item, "us")).toEqual([quantity, unit]);
});

test("uses cups from a quarter of a cup", () => {
  expect(shown(millilitres(59), "us")[1]).toBe("tablespoon");
});

test("does not round a trace to nothing", () => {
  expect(convert(grams(0.1), "us").quantity).toBeCloseTo(0.0035, 4);
});

describe("does not change an ingredient", () => {
  test.each([
    ["already in US units", make("fluid_ounce", 4, 0.5), "us"],
    ["already metric", grams(1000), "metric"],
    ["with the units as written", ounces(4), "as-written"],
  ])("%s", (_, item, system) => {
    expect(convert(item, system, 10)).toBe(item);
  });
});

test("selects the unit and rounds after scaling", () => {
  expect(shown(ounces(4), "metric", 10)).toEqual([1.15, "kilogram"]);
  // Not 345, which is 3 times the rounded 115
  expect(shown(ounces(4), "metric", 3)).toEqual([340, "gram"]);
});

test("keeps the rest of the ingredient, but nothing of its old unit", () => {
  const item = { ...grams(100), note: "sifted", referenceId: "a" };
  expect(convert(item, "us")).toEqual({ ...item, quantity: 3.5, unit: { name: "ounce", fraction: true } });
});
