import { expect, test } from "vitest";
import { findFood, guessLabelId, readProduct } from "./shoppingProducts.js";

const KG = { id: "kg", name: "kilogram", pluralName: "kilogramy", abbreviation: "kg" };

test.each([
  ["mleko", "mleko", 0, null, ""],
  ["2 kg ziemniaków", "ziemniaków", 2, "kg", ""],
  ["1,5kg mąki", "mąki", 1.5, "kg", ""],
  ["ziemniaki 2 kg", "ziemniaki", 2, "kg", ""],
  ["1/2 kg sera", "sera", 0.5, "kg", ""],
  ["10 jajek", "jajek", 10, null, ""],
  ["6 szt. bułek", "bułek", 6, null, ""],
  ["bułki x6", "bułki", 6, null, ""],
  ["2x mleko", "mleko", 2, null, ""],
  ["2 duże pizze", "duże pizze", 2, null, ""],
  ["2 l mleka", "mleka", 0, null, "2 l"],
  ["2 butelki wody", "wody", 0, null, "2 butelki"],
  ["mleko 3,2%", "mleko", 0, null, "3,2%"],
  ["2 l mleka 3,2%", "mleka", 0, null, "2 l, 3,2%"],
  ["mąka 450", "mąka 450", 0, null, ""],
  ["7up", "7up", 0, null, ""],
  ["7up puszka", "7up puszka", 0, null, ""],
  ["500", "500", 0, null, ""],
  ["100%", "100%", 0, null, ""],
])("reads the amount: %s", (text, name, quantity, unitId, note) => {
  const result = readProduct(text, [KG]);
  expect([result.name, result.quantity, result.unit?.id ?? null, result.note]).toEqual([name, quantity, unitId, note]);
});

test("finds a food in another form, but never a different product", () => {
  const foods = [{ name: "ziemniak", pluralName: "ziemniaki" }, { name: "mleko kokosowe" }, { name: "Żurawina" }, { name: "cola", aliases: [{ name: "kola" }] }];
  const find = name => findFood(name, foods)?.name;
  expect(["ziemniaków", "Ziemniaki", "zurawina", "kola", "mleka kokosowego"].map(find)).toEqual(["ziemniak", "ziemniak", "Żurawina", "cola", undefined]);
  expect(["mleko", "ziemniaki młode", "500"].map(find)).toEqual([undefined, undefined, undefined]);
});

test("takes the label from similar foods", () => {
  const foods = [{ name: "mleko", labelId: "a" }, { name: "kefir", labelId: "a" }, { name: "ser", labelId: "b" }, { name: "jogurt" }, { name: "chleb", labelId: "c" }];
  expect(guessLabelId("maślanka", foods, "pl")).toBe("a");
  expect(guessLabelId("karma dla psa", foods, "pl")).toBeNull();
  expect(guessLabelId("coś dziwnego", foods, "pl")).toBeNull();
});
