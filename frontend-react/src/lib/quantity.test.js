import { expect, test } from "vitest";
import { formatQuantity, ingredientText } from "./quantity.js";

test("scales and uses the decimal separator of the language", () => {
  expect(formatQuantity(1, 1.5, "pl-PL")).toBe("1,5");
  expect(formatQuantity(1, 1.5, "en-US")).toBe("1.5");
});

test("rounds long fractions", () => expect(formatQuantity(1, 1 / 3, "en-US")).toBe("0.33"));

test("leaves out what is missing", () => {
  expect(ingredientText({ quantity: 0, food: { name: "sól" } }, 2, "pl-PL")).toBe("sól");
  expect(ingredientText({ quantity: 200, unit: { name: "g" }, food: { name: "ryż" } }, 2, "pl-PL")).toBe("400 g ryż");
});
