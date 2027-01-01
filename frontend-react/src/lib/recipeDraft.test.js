import { expect, test } from "vitest";
import {
  applyParsed, checkDraft, fromDraft, mergeStep, missingNames, moveItem, newIngredient, newStep, parseMinutes, removeItem, splitLines, toDraft,
} from "./recipeDraft.js";

const flour = { id: "f1", name: "mąka", pluralName: "mąki" };
const gram = { id: "u1", name: "gram", abbreviation: "g" };
const OPTIONS = { units: [gram], foods: [flour, { id: "f2", name: "masło", aliases: [{ name: "masełko" }] }], categories: [], tags: [{ id: "t1", name: "Szybkie" }], tools: [] };
const RECIPE = {
  id: "r", name: "Chleb", slug: "chleb", image: "abc", recipeServings: 3, recipeYieldQuantity: 1 / 3, recipeYield: "blachy",
  totalTimeSeconds: 100, totalTime: "i cała noc", orgURL: null, recipeCategory: [], tags: [{ id: "t1", name: "Szybkie", groupId: "g" }], tools: [],
  recipeIngredient: [
    { referenceId: "a", title: "Ciasto", quantity: 1 / 3, unit: gram, food: flour, note: "", display: "1/3 g mąki", originalText: "mąka", substitutions: [{ substituteFoodId: "f2", substituteFood: { id: "f2", name: "masło" }, note: "zimne" }] },
    { referenceId: "b", title: "", quantity: 0, unit: null, food: null, note: "szczypta soli" },
  ],
  recipeInstructions: [{ id: "s", title: "", summary: "", text: "Wymieszaj", durationSeconds: 90, ingredientReferences: [{ referenceId: "a" }], noteReferences: [{ referenceId: "n" }] }],
  notes: [{ referenceId: "n", title: "Uwaga", text: "Gorące" }], nutrition: { calories: "250", fatContent: null }, settings: { public: true }, assets: [], extras: { my: "value" },
};
const draftOf = (changes = {}) => ({ ...toDraft(RECIPE, "pl-PL"), ...changes });
const save = draft => fromDraft(draft, RECIPE, OPTIONS, "pl-PL");

test("a form that nobody touched saves the same recipe, also with rounded numbers and parts that it does not show", () => {
  expect({ ...save(draftOf()), image: "abc" }).toMatchObject({ ...RECIPE, recipeIngredient: RECIPE.recipeIngredient.map(item => ({ ...item, title: item.title || null, display: "" })) });
});

test("does not send the image, which has its own requests", () => {
  expect(save(draftOf())).not.toHaveProperty("image");
});

test("saves typed texts as numbers, known names as foods and new substitutes as notes", () => {
  const ingredient = newIngredient({ quantity: "1 1/2", unit: "g", food: "Masełko", note: " miękkie ", substitutes: ["mąka", "co jest w domu"] });
  const saved = save(draftOf({ servings: "4,5", totalMinutes: "1:30", ingredients: [ingredient] }));
  expect(saved).toMatchObject({ recipeServings: 4.5, totalTimeSeconds: 5400 });
  expect(saved.recipeIngredient).toMatchObject([{
    quantity: 1.5, unit: { id: "u1" }, food: { id: "f2" }, note: "miękkie",
    substitutions: [{ substituteFoodId: "f1", note: null }, { substituteFoodId: null, note: "co jest w domu" }],
  }]);
});

test("empty rows are not saved", () => {
  const saved = save(draftOf({ ingredients: [newIngredient()], steps: [newStep(), newStep({ text: "Piecz" })], notes: [] }));
  expect([saved.recipeIngredient, saved.recipeInstructions.map(step => step.text)]).toEqual([[], ["Piecz"]]);
});

test("asks to create only new names, each one once", () => {
  const items = ["cukier", "Cukier", "mąka", "mąki"].map(food => newIngredient({ food, unit: "szczypta" }));
  expect(missingNames(draftOf({ ingredients: items, tags: ["szybkie", "Święta"] }), OPTIONS))
    .toEqual({ units: ["szczypta"], foods: ["cukier"], categories: [], tags: ["Święta"], tools: [] });
});

test("points to the wrong fields", () => {
  const wrong = newIngredient({ quantity: "dwa" });
  expect(checkDraft(draftOf({ name: " ", prepMinutes: "długo", ingredients: [wrong] }))).toEqual({
    name: "home.edit.name-missing", prepMinutes: "home.edit.minutes-wrong", [wrong.key]: "home.shopping.quantity-wrong",
  });
  expect(checkDraft(draftOf())).toEqual({});
});

test("a section goes on when its first item is removed", () => {
  const { ingredients } = draftOf();
  expect(removeItem(ingredients, "a")).toMatchObject([{ key: "b", title: "Ciasto" }]);
  expect(moveItem(ingredients, "b", -1).map(({ key }) => key)).toEqual(["b", "a"]);
  expect(moveItem(ingredients, "a", -1)).toBe(ingredients);
});

test("joins two steps", () => {
  const steps = [newStep({ text: "A", ingredients: ["x"] }), newStep({ text: "B", ingredients: ["x", "y"] })];
  expect(mergeStep(steps, steps[1].key)).toMatchObject([{ key: steps[0].key, text: "A\n\nB", ingredients: ["x", "y"] }]);
});

test("splits a pasted list, but keeps the amounts", () => {
  expect(splitLines("- 2 jajka\n\n 1. Wymieszaj\n• sól\n1,5 szklanki mleka\n10 g cukru")).toEqual(["2 jajka", "Wymieszaj", "sól", "1,5 szklanki mleka", "10 g cukru"]);
});

test.each([["", 0], ["90", 90], ["1:30", 90], ["1,5", 1.5], ["godzina", null]])("%j is %j minutes", (text, expected) => expect(parseMinutes(text)).toBe(expected));

test("the parser fills only the ingredients that are a plain text", () => {
  const [plain, ready] = [newIngredient({ note: "2 g mąki" }), newIngredient({ food: "masło" })];
  const result = { quantity: 2, unit: gram, food: flour, note: "" };
  const [first, second] = applyParsed([plain, ready], new Map([[plain.key, result], [ready.key, result]]), "pl-PL");
  expect(first).toMatchObject({ quantity: "2", unit: "gram", food: "mąka", note: "", source: { originalText: "2 g mąki" } });
  expect(second).toBe(ready);
});
