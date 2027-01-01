import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test } from "vitest";
import { enqueue, readQueue } from "../../api/shoppingQueue.js";
import { queryClient } from "../../app/queryClient.js";
import { signOut, startSession } from "../../app/session.js";
import { t } from "../../i18n/i18n.js";
import { openApp } from "../../test/app.jsx";
import { fakeServer, makeToken, setCookie } from "../../test/server.js";

const LISTS = "/api/households/shopping/lists";
const CATEGORIES = "/api/households/shopping/categories";
const ITEMS = "/api/households/shopping/items";
let items;
let down;
let refused;
let recipes;
let calls;
let categories;
let foods;
let mayAddFoods;

/** A server that keeps one list. `down` cuts the connection, `refused` makes it refuse every change. */
beforeEach(() => {
  queryClient.clear();
  localStorage.clear();
  setCookie(makeToken("u1"));
  startSession();
  [down, refused] = [false, false];
  recipes = [];
  foods = [];
  mayAddFoods = true;
  categories = { categories: [], rules: [] };
  items = [{ id: "milk", note: "milk", quantity: 1, checked: false, position: 0 }];
  calls = fakeServer(({ method, url, data }) => {
    if (url === "/api/users/self") return [200, { id: "u1", username: "anna", groupSlug: "home" }];
    if (down) return [0];
    if (url.startsWith("/api/foods")) {
      if (method === "get") return [200, { items: foods }];
      if (!mayAddFoods) return [403];
      foods = [...foods, { ...JSON.parse(data), id: `food-${foods.length}` }];
      return [201, foods.at(-1)];
    }
    if (url.startsWith("/api/units")) return [200, { items: [{ id: "kg", name: "kilogram", abbreviation: "kg" }] }];
    if (!url.startsWith("/api/households/shopping")) return [200, {}];
    if (url === `${LISTS}/l1`) return [200, { id: "l1", name: "Shop", listItems: items, labelSettings: [], recipeReferences: recipes }];
    if (url.startsWith(CATEGORIES)) {
      if (method === "post") categories = { categories: JSON.parse(data).map((category, position) => ({ ...category, id: category.department, position })), rules: [] };
      if (url.endsWith("/order")) {
        if (down) return [0];
        const place = id => JSON.parse(data).indexOf(id);
        const moved = categories.categories.map(category => ({ ...category, position: place(category.id) })).toSorted((a, b) => a.position - b.position);
        categories = { ...categories, categories: moved };
      }
      else if (method === "put") {
        const rule = JSON.parse(data);
        if (!categories.categories.some(({ id }) => id === rule.categoryId)) return [404];
        categories = { ...categories, rules: [{ ...rule, id: "rule" }] };
      }
      return [200, categories];
    }
    if (method === "get" && url.startsWith(ITEMS)) {
      const item = items.find(({ id }) => url.endsWith(id));
      return item ? [200, item] : [404];
    }
    if (method === "get") return [200, { items: [{ id: "l1", name: "Shop", recipeReferences: [] }] }];
    if (refused) return [422];
    if (url.endsWith("/delete")) {
      recipes = [];
      items = items.filter(item => item.checked);
      return [200, {}];
    }
    if (method === "post") items = [...items, JSON.parse(data)];
    if (method === "put") items = items.map(item => (url.endsWith(item.id) ? JSON.parse(data) : item));
    if (method === "delete") items = items.filter(item => !url.includes(item.id));
    return [200, {}];
  });
});

const add = async (name) => {
  await userEvent.type(await screen.findByLabelText(t("home.shopping.item")), name);
  await userEvent.click(screen.getByRole("button", { name: t("home.shopping.add") }));
};

test("changes made without a connection wait, and then keep what others did", async () => {
  const router = openApp("/shopping-lists");
  const milk = await screen.findByRole("checkbox", { name: /milk/ });
  expect(router.state.location.pathname).toBe("/shopping-lists/l1");

  down = true;
  await userEvent.click(milk);
  await add("tea");
  expect(screen.getByRole("checkbox", { name: /milk/ }).checked).toBe(true);
  expect(await screen.findByText(new RegExp(t("home.shopping.waiting", 2)))).toBeTruthy();
  expect(readQueue("u1")).toHaveLength(2);

  down = false;
  items = [{ ...items[0], quantity: 3 }];
  window.dispatchEvent(new Event("online"));
  await waitFor(() => expect(readQueue("u1")).toEqual([]));
  expect(items).toMatchObject([{ id: "milk", quantity: 3, checked: true }, { food: { name: "tea" }, foodId: "food-0", note: "", shoppingListId: "l1" }]);
  await waitFor(() => expect(screen.queryByText(new RegExp(t("home.shopping.offline")))).toBeNull());
});

test("a create that already reached the server is not sent twice", async () => {
  items = [...items, { id: "tea", note: "tea", quantity: 0, checked: false }];
  enqueue("u1", { listId: "l1", itemId: "tea", type: "create", changes: { note: "tea", checked: true } });
  openApp("/shopping-lists/l1");
  await waitFor(() => expect(readQueue("u1")).toEqual([]));
  expect(calls).not.toContain(`post ${ITEMS}`);
  expect(items).toMatchObject([{ id: "milk" }, { id: "tea", checked: true }]);
});

test("a refused change is not lost silently", async () => {
  refused = true;
  openApp("/shopping-lists/l1");
  await userEvent.click(await screen.findByRole("checkbox", { name: /milk/ }));
  expect(await screen.findByText(t("home.shopping.rejected", 1))).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: t("home.shopping.drop-rejected") }));
  expect(screen.getByRole("checkbox", { name: /milk/ }).checked).toBe(false);
});

test("changes the quantity, and removes the checked items after a question", async () => {
  openApp("/shopping-lists/l1");
  await userEvent.click(await screen.findByRole("button", { name: t("home.shopping.edit-item", { name: "milk" }) }));
  const editor = await screen.findByRole("dialog");
  const quantity = within(editor).getByLabelText(t("home.shopping.quantity"));
  await userEvent.clear(quantity);
  await userEvent.type(quantity, "1/2");
  await userEvent.click(within(editor).getByRole("button", { name: t("general.save") }));
  await waitFor(() => expect(items[0].quantity).toBe(0.5));

  await userEvent.click(screen.getByRole("checkbox", { name: /milk/ }));
  await userEvent.click(await screen.findByRole("button", { name: t("home.shopping.remove-checked") }));
  await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: t("general.delete") }));
  await waitFor(() => expect(items).toEqual([]));
});

test("sign-out leaves nothing for the next person", async () => {
  enqueue("u1", { listId: "l1", itemId: "tea", type: "create", changes: { note: "tea" } });
  await signOut();
  expect(readQueue("u1")).toEqual([]);
});

const openMenuItem = async (name) => {
  await userEvent.click(await screen.findByRole("button", { name: t("home.shopping.lists") }));
  await userEvent.click(await screen.findByRole("menuitem", { name }));
};

test("reorders items with the buttons", async () => {
  items = [...items, { id: "tea", note: "tea", quantity: 0, checked: false, position: 1 }];
  openApp("/shopping-lists/l1");
  await openMenuItem(t("home.shopping.order-items"));
  const dialog = await screen.findByRole("dialog");
  await userEvent.click(within(dialog).getByRole("button", { name: t("home.order.down", { name: "tea" }) }));
  await userEvent.click(within(dialog).getByRole("button", { name: t("home.order.up", { name: "tea" }) }));
  expect(within(dialog).getByText(t("home.order.moved", { name: "tea", place: 1, count: 2 }))).toBeTruthy();
  await userEvent.click(within(dialog).getByRole("button", { name: t("general.save") }));
  await waitFor(() => expect(items).toMatchObject([{ id: "milk", position: 1 }, { id: "tea", position: 0 }]));
});

test("search hides the actions for the whole cart, and a new item closes it", async () => {
  items = [...items, { id: "tea", note: "tea", quantity: 0, checked: true }];
  openApp("/shopping-lists/l1");
  expect(await screen.findByRole("button", { name: t("shopping-list.uncheck-all-items") })).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: t("home.shopping.search") }));
  await userEvent.type(screen.getByRole("searchbox"), "tea");
  expect(screen.queryByRole("checkbox", { name: /milk/ })).toBeNull();
  expect(screen.queryByRole("button", { name: t("home.shopping.remove-checked") })).toBeNull();
  await add("salt");
  expect(screen.queryByRole("searchbox")).toBeNull();
  expect(screen.getByRole("checkbox", { name: /milk/ })).toBeTruthy();
});

test("unchecks everything after a question", async () => {
  items = [{ ...items[0], checked: true }];
  openApp("/shopping-lists/l1");
  await userEvent.click(await screen.findByRole("button", { name: t("shopping-list.uncheck-all-items") }));
  await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: t("shopping-list.uncheck-all-items") }));
  await waitFor(() => expect(items[0].checked).toBe(false));
});

test("takes a recipe off only after the server knows what is in the cart", async () => {
  recipes = [{ id: "ref", recipeId: "r1", recipeQuantity: 2, recipe: { id: "r1", name: "Soup", slug: "soup" } }];
  openApp("/shopping-lists/l1");
  const removeSoup = async () => {
    await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: t("home.shopping.remove-recipe") }));
  };
  const milk = await screen.findByRole("checkbox", { name: /milk/ });
  down = true;
  await userEvent.click(milk);
  await userEvent.click(screen.getByRole("button", { name: t("home.shopping.remove-recipe-name", { name: "Soup" }) }));
  await removeSoup();
  expect(await screen.findByText(t("home.shopping.needs-connection"))).toBeTruthy();
  expect(calls.some(call => call.endsWith("/delete"))).toBe(false);
  down = false;
  await removeSoup();
  await waitFor(() => expect(recipes).toEqual([]));
  expect(items).toMatchObject([{ id: "milk", checked: true }]);
});

const groupOf = name => screen.getByRole("checkbox", { name }).closest("section").querySelector("h2").textContent;
const DEPARTMENT = department => t(`home.shopping.departments.${department}`);

test("own categories sort the list, and nobody else notices", async () => {
  items = [...items, { id: "soap", note: "soap", quantity: 0, checked: false, position: 1, label: { id: "x", name: "Label" } }];
  openApp("/shopping-lists/l1");
  await screen.findByRole("checkbox", { name: /milk/ });
  expect(groupOf(/milk/)).toBe(t("home.shopping.other"));
  expect(groupOf(/soap/)).toBe("Label");

  await openMenuItem(t("home.shopping.own-categories"));
  await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: t("home.shopping.turn-on") }));
  await waitFor(() => expect(groupOf(/milk/)).toBe(DEPARTMENT("dairy")));
  expect(groupOf(/soap/)).toBe(DEPARTMENT("hygiene"));
  expect(calls.filter(call => call.startsWith("put"))).toEqual([]);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await userEvent.click(screen.getByRole("button", { name: t("home.shopping.lists") }));
  expect(await screen.findByRole("menuitem", { name: t("home.shopping.copy") })).toBeTruthy();
  expect(screen.queryByRole("menuitem", { name: t("home.shopping.own-categories") })).toBeNull();
});

const OWN = { categories: [{ id: "a", name: "Aisle", position: 0, department: "dairy" }, { id: "b", name: "Breakfast", position: 1 }], rules: [] };
const moveMilk = async () => {
  await userEvent.click(await screen.findByRole("button", { name: t("home.shopping.edit-item", { name: "milk" }) }));
  const editor = await screen.findByRole("dialog");
  await userEvent.click(within(editor).getByRole("combobox", { name: t("home.shopping.category") }));
  await userEvent.click(await screen.findByRole("option", { name: "Breakfast" }));
  expect(within(editor).getByText(t("home.shopping.category-remembered", { phrase: "milk" }))).toBeTruthy();
  await userEvent.click(within(editor).getByRole("button", { name: t("general.save") }));
};

test("a correction works without a connection and for the next product", async () => {
  categories = OWN;
  openApp("/shopping-lists/l1");
  await waitFor(() => expect(groupOf(/milk/)).toBe("Aisle"));
  down = true;
  await moveMilk();
  await waitFor(() => expect(groupOf(/milk/)).toBe("Breakfast"));
  await add("fresh milk 2 l");
  expect(groupOf(/fresh milk/)).toBe("Breakfast");
  expect(readQueue("u1")).toHaveLength(2);

  down = false;
  window.dispatchEvent(new Event("online"));
  await waitFor(() => expect(readQueue("u1")).toEqual([]));
  expect(categories.rules).toMatchObject([{ phrase: "milk", categoryId: "b" }]);
  expect(items[0]).not.toHaveProperty("labelId");
  expect(groupOf(/fresh milk/)).toBe("Breakfast");
});

test("a correction to a category that another device removed goes away quietly", async () => {
  categories = OWN;
  openApp("/shopping-lists/l1");
  await waitFor(() => expect(groupOf(/milk/)).toBe("Aisle"));
  categories = { ...OWN, categories: [OWN.categories[0]] };
  await moveMilk();
  await waitFor(() => expect(readQueue("u1")).toEqual([]));
  await waitFor(() => expect(groupOf(/milk/)).toBe("Aisle"));
  expect(screen.queryByText(t("home.shopping.rejected", 1))).toBeNull();
});

test("reorders the own categories, and keeps the dialog when the server does not answer", async () => {
  items = [...items, { id: "tea", note: "tea", quantity: 0, checked: false, position: 1 }];
  categories = { ...OWN, rules: [{ id: "rule", phrase: "tea", categoryId: "b" }] };
  openApp("/shopping-lists/l1");
  await waitFor(() => expect(groupOf(/milk/)).toBe("Aisle"));
  const headings = () => screen.getAllByRole("heading", { level: 2 }).map(heading => heading.textContent);
  expect(headings()).toEqual(["Aisle", "Breakfast"]);

  await openMenuItem(t("home.shopping.order-categories"));
  const dialog = await screen.findByRole("dialog");
  await userEvent.click(within(dialog).getByRole("button", { name: t("home.order.up", { name: "Breakfast" }) }));
  down = true;
  await userEvent.click(within(dialog).getByRole("button", { name: t("general.save") }));
  expect(await within(dialog).findByText(t("home.shopping.needs-connection"))).toBeTruthy();
  down = false;
  await userEvent.click(within(dialog).getByRole("button", { name: t("general.save") }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(headings()).toEqual(["Breakfast", "Aisle"]);
});

test("a new product becomes a food, and the next time it is the same one", async () => {
  foods = [{ id: "potato", name: "potato", pluralName: "potatoes" }];
  openApp("/shopping-lists/l1");
  await add("2 kg potatoes");
  await add("3 gizmos 50%");
  await add("gizmos");
  await waitFor(() => expect(items).toHaveLength(4));
  expect(items.slice(1)).toMatchObject([
    { foodId: "potato", quantity: 2, unitId: "kg", note: "" },
    { foodId: "food-1", quantity: 3, unitId: null, note: "50%" },
    { foodId: "food-1", quantity: 0, note: "" },
  ]);
  expect(foods.map(({ name }) => name)).toEqual(["potato", "gizmos"]);
});

test("without the right to add foods a known product is a food, and a new one stays a note", async () => {
  mayAddFoods = false;
  foods = [{ id: "potato", name: "potato" }];
  openApp("/shopping-lists/l1");
  await add("potato");
  await add("2 kg gizmos");
  await waitFor(() => expect(readQueue("u1")).toEqual([]));
  expect(items.slice(1)).toMatchObject([{ foodId: "potato" }, { foodId: null, note: "2 kg gizmos", quantity: 0 }]);
  expect(screen.queryByText(t("home.shopping.rejected", 1))).toBeNull();
});

test("changes the product and its note", async () => {
  items = [{ id: "milk", food: { id: "f1", name: "milk" }, foodId: "f1", note: "", quantity: 2, checked: false, position: 0 }];
  openApp("/shopping-lists/l1");
  await userEvent.click(await screen.findByRole("button", { name: t("home.shopping.edit-item", { name: "milk" }) }));
  const editor = within(await screen.findByRole("dialog"));
  await userEvent.clear(editor.getByLabelText(t("home.shopping.item")));
  await userEvent.type(editor.getByLabelText(t("home.shopping.item")), "gizmo");
  await userEvent.type(editor.getByLabelText(t("home.shopping.note")), "blue");
  await userEvent.click(editor.getByRole("button", { name: t("general.save") }));
  await waitFor(() => expect(items[0]).toMatchObject({ foodId: "food-0", food: { name: "gizmo" }, note: "blue", quantity: 2 }));
});
