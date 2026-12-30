import { expect, test } from "vitest";
import { addChange, applyChanges, finishChange, readFailure } from "./shoppingChanges.js";

const change = (type, changes, rev = 1, itemId = "a") => ({ listId: "l", itemId, type, changes, rev });

test("joins the changes of one item", () => {
  expect(addChange([change("create", { note: "milk" })], change("update", { checked: true }, 2)))
    .toEqual([change("create", { note: "milk", checked: true }, 2)]);
  expect(addChange([change("update", { checked: true })], change("delete", undefined, 2))).toEqual([change("delete", undefined, 2)]);
  expect(addChange([change("delete")], change("update", { checked: true }, 2))).toEqual([change("delete")]);
});

test("keeps what the user did while the change was sent", () => {
  const sent = change("create", { note: "milk" });
  expect(finishChange([sent], sent)).toEqual([]);
  expect(finishChange([change("create", { note: "milk", checked: true }, 2)], sent)).toEqual([change("update", { note: "milk", checked: true }, 2)]);
  expect(finishChange([change("delete", undefined, 2)], sent)).toEqual([change("delete", undefined, 2)]);
});

test("a waiting change keeps the fields that another person changed", () => {
  const items = [{ id: "a", note: "milk", quantity: 3, checked: false }, { id: "b" }];
  expect(applyChanges(items, [change("update", { checked: true }), change("delete", undefined, 1, "b"), change("create", { note: "tea" }, 1, "c")]))
    .toEqual([{ id: "a", note: "milk", quantity: 3, checked: true }, { id: "c", note: "tea" }]);
});

test("does not bring back an item that another person removed", () =>
  expect(applyChanges([], [change("update", { checked: true })])).toEqual([]));

test.each([[undefined, "stop"], [401, "stop"], [500, "later"], [429, "later"], [404, "rejected"], [422, "rejected"]])(
  "the status %j means %j", (status, expected) => expect(readFailure({ response: status && { status } })).toBe(expected));
