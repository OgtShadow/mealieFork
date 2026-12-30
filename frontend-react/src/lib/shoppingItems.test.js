import { expect, test } from "vitest";
import { arrangeItems, chooseList, parseQuantity } from "./shoppingItems.js";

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
