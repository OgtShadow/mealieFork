import { expect, test } from "vitest";
import { newRule, readRules, writeRules } from "./recipeRules.js";

const part = (attributeName, relationalOperator, value, more) => ({ attributeName, relationalOperator, value, ...more });

test("reads a filter of the server and writes the same text", () => {
  const filter = { parts: [
    part("tags.id", "IN", ["1", "2"]),
    part("total_time_seconds", "<=", "1800", { logicalOperator: "AND" }),
    part("last_made", "<=", "$NOW-30d", { logicalOperator: "AND" }),
    part("created_at", ">=", "2026-01-31", { logicalOperator: "AND" }),
    part("rating", "IS", null, { logicalOperator: "AND" }),
  ] };
  const rules = readRules(filter);
  expect(rules.rules.map(rule => rule.value)).toEqual(["", "30", "30", "2026-01-31", ""]);
  expect(writeRules(rules)).toBe(`tags.id IN ["1","2"] AND total_time_seconds <= 1800 AND last_made <= $NOW-30d AND created_at >= "2026-01-31" AND rating IS NULL`);
});

test("one matching rule can be enough", () => {
  const filter = { parts: [part("rating", ">=", "4"), part("household_id", "IN", "h", { logicalOperator: "OR" })] };
  expect(writeRules(readRules(filter))).toBe(`rating >= 4 OR household_id IN ["h"]`);
});

test("leaves out rules that are not finished", () => {
  expect(writeRules({ rules: [newRule(), { ...newRule("rating"), value: "x" }, { ...newRule("rating"), value: "4,5" }] })).toBe("rating >= 4.5");
  expect(writeRules({ rules: [] })).toBe("");
});

test.each([
  ["brackets", [part("rating", ">", "1", { leftParenthesis: "(" })]],
  ["AND together with OR", [part("rating", ">", "1"), part("rating", "<", "5", { logicalOperator: "OR" }), part("rating", "=", "3", { logicalOperator: "AND" })]],
  ["an unknown field", [part("slug", "=", "x")]],
  ["an unknown date", [part("last_made", "<=", "2026-01-01")]],
])("does not pretend to understand %s", (_, parts) => {
  expect(readRules({ parts })).toBeNull();
});

test("no filter means no rules", () => {
  expect(readRules(null)).toEqual({ rules: [], any: false });
});
