import { expect, test } from "vitest";
import { arrangeItems, chooseList, innerRecipes, listAsText, matches, moveItems, parseQuantity } from "./shoppingItems.js";

test("groups by label in the order of the list, without a label last, and puts the newest in the cart first", () => {
  const [dairy, fruit] = [{ id: "d" }, { id: "f" }];
  const items = [
    { id: 1, position: 0 }, { id: 2, position: 2, label: dairy }, { id: 3, position: 1, label: dairy }, { id: 4, position: 0, label: fruit },
    { id: 5, checked: true, updatedAt: "1" }, { id: 6, checked: true, updatedAt: "2" },
  ];
  const { groups, inCart } = arrangeItems(items, [{ labelId: "f", position: 0 }, { labelId: "d", position: 1 }]);
  expect(groups.map(group => group.items.map(item => item.id))).toEqual([[4], [3, 2], [1]]);
  expect(inCart.map(item => item.id)).toEqual([6, 5]);
});

test("opens the last used list, then the own one", () => {
  const lists = [{ id: "a", userId: "x" }, { id: "b", userId: "me" }];
  expect(chooseList(lists, "a", "me").id).toBe("a");
  expect(chooseList(lists, "gone", "me").id).toBe("b");
  expect(chooseList([], "a", "me")).toBeUndefined();
});

test.each([["", 0], ["2", 2], ["1,5", 1.5], [".5", 0.5], ["1/2", 0.5], ["1 1/2", 1.5], ["1/0", null], ["dwa", null], ["-1", null]])(
  "reads %j as %j", (text, expected) => expect(parseQuantity(text)).toBe(expected));

test("gives new positions only to the items that need them", () => {
  const [a, b, c] = [{ id: "a", position: 1 }, { id: "b", position: 4 }, { id: "c", position: 6 }];
  expect(moveItems([b, a, c])).toEqual([{ item: b, position: 1 }, { item: a, position: 4 }]);
  expect(moveItems([a, b, c])).toEqual([]);
  // Items from a recipe often share one position
  expect(moveItems([{ position: 0 }, { position: 0 }, { position: 0 }]).map(({ position }) => position)).toEqual([1, 2]);
});

test.each([["Żółty ser", "zolty", true], ["ser żółty", "żół ser", true], ["masło", "maslo", true], ["masło", "mleko", false]])(
  "%j matches %j: %s", (text, search, expected) => expect(matches(text, search)).toBe(expected));

test("writes the list as text", () => {
  const groups = [{ label: { name: "Dairy" }, items: ["milk"] }, { label: null, items: ["soap", "salt"] }];
  const print = item => item;
  expect(listAsText(groups, { other: "Other", print })).toBe("[Dairy]\nmilk\n\n[Other]\nsoap\nsalt");
  expect(listAsText(groups, { markdown: true, other: "Other", print })).toBe("# Dairy\n- [ ] milk\n\n# Other\n- [ ] soap\n- [ ] salt");
  expect(listAsText(groups.slice(1), { other: "Other", print })).toBe("soap\nsalt");
});

test("finds the recipes inside a recipe with their scales", () => {
  const stock = { id: "stock", recipeIngredient: [{ quantity: 1 }] };
  const sauce = { id: "sauce", recipeIngredient: [{ quantity: 2, referencedRecipe: stock }] };
  expect(innerRecipes([{ quantity: 3 }, { quantity: 0.5, referencedRecipe: sauce }, { quantity: 0, referencedRecipe: stock }], 2))
    .toEqual([{ recipeId: "sauce", scale: 1 }, { recipeId: "stock", scale: 2 }, { recipeId: "stock", scale: 2 }]);
  expect(innerRecipes(undefined)).toEqual([]);
});
