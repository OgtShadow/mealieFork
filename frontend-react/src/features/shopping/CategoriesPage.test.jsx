import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { queryClient } from "../../app/queryClient.js";
import { startSession } from "../../app/session.js";
import { t } from "../../i18n/i18n.js";
import { openApp } from "../../test/app.jsx";
import { fakeServer, makeToken, setCookie } from "../../test/server.js";

// The real one has hundreds of products
vi.mock("../../lib/catalog.js", () => ({ loadCatalog: async () => [{ name: "milk" }, { name: "butter" }] }));

const URL = "/api/households/shopping/categories";
const DAIRY = { id: "a", name: "Aisle", color: "#111111", position: 0, department: "dairy", labelId: "label" };
const PARTY = { id: "b", name: "Party", color: "#222222", position: 1, department: null, labelId: null };
let set;
let sent;
let copyStatus;

beforeEach(() => {
  queryClient.clear();
  localStorage.clear();
  setCookie(makeToken("u1"));
  startSession();
  set = { categories: [DAIRY, PARTY], rules: [] };
  sent = [];
  copyStatus = 200;
  fakeServer(({ method, url, data }) => {
    if (url === "/api/users/self") return [200, { id: "u1", username: "anna", groupSlug: "home", householdId: "h" }];
    if (url.startsWith(URL)) {
      if (method === "get") return [200, set];
      const body = data ? JSON.parse(data) : null;
      sent.push([method, url.slice(URL.length), body]);
      const id = url.split("/").at(-1);
      if (url.includes("copy-from")) {
        if (copyStatus === 200) set = { categories: [{ ...PARTY, name: "Copied" }], rules: [] };
        return [copyStatus, set];
      }
      if (method === "post") set = { ...set, categories: [...set.categories, { ...body[0], id: "new", position: 9 }] };
      else if (url.endsWith("/rules")) set = { ...set, rules: [...set.rules, { ...body, id: `r${set.rules.length + 1}` }] };
      else if (url.includes("/rules/")) set = { ...set, rules: set.rules.filter(rule => rule.id !== id) };
      else if (method === "put") set = { ...set, categories: set.categories.map(category => (category.id === id ? { ...category, ...body } : category)) };
      else set = { ...set, categories: set.categories.filter(category => category.id !== id) };
      return [200, set];
    }
    if (url.startsWith("/api/foods")) return [200, { items: [{ id: "f1", name: "Milk" }, { id: "f2", name: "Gizmo" }] }];
    if (url.startsWith("/api/households/shopping/items")) return [200, { items: [{ id: "i1", note: "2 l milk" }, { id: "i2", note: "3 balloons" }] }];
    if (url.startsWith("/api/groups/members")) return [200, { items: [{ id: "u1", username: "anna", householdId: "h" }, { id: "u2", username: "jan", householdId: "h" }] }];
    return [200, { items: [] }];
  });
});

const press = async (name, where = screen) => userEvent.click(await where.findByRole("button", { name }));
const dialog = async () => within(await screen.findByRole("dialog"));
const pick = async (name, option, where = screen) => {
  await userEvent.click(await where.findByRole("combobox", { name }));
  await userEvent.click(await screen.findByRole("option", { name: option }));
};
const select = name => screen.findByRole("combobox", { name: t("home.shopping.category-of", { name }) });

test("adds a category, and a change keeps the label", async () => {
  openApp("/user/shopping-categories");
  await press(t("home.shopping.category-add"));
  const form = await dialog();
  await press(t("general.save"), form);
  expect(form.getByText(t("home.form.required"))).toBeTruthy();
  await userEvent.type(form.getByLabelText(new RegExp(`^${t("home.shopping.category-name")}`)), "Garden");
  await press(t("general.save"), form);
  expect(await screen.findByRole("link", { name: /^Garden/ })).toBeTruthy();
  expect(sent[0]).toEqual(["post", "", [{ name: "Garden", color: "#2F6B4A", department: null, labelId: null }]]); // token-check-ignore

  await press(t("home.plan.actions", { name: "Aisle" }));
  await userEvent.click(await screen.findByRole("menuitem", { name: t("general.edit") }));
  const edit = await dialog();
  await userEvent.type(edit.getByLabelText(new RegExp(`^${t("home.shopping.category-name")}`)), " 2");
  await press(t("general.save"), edit);
  expect(await screen.findByRole("link", { name: /^Aisle 2/ })).toBeTruthy();
  expect(sent[1]).toEqual(["put", "/a", { name: "Aisle 2", color: "#111111", department: "dairy", labelId: "label" }]);
});

test("asks before it turns the categories off", async () => {
  openApp("/user/shopping-categories");
  await press(t("home.shopping.turn-off"));
  expect(sent).toEqual([]);
  await press(t("home.shopping.turn-off"), await dialog());
  expect(await screen.findByText(t("home.shopping.no-categories"))).toBeTruthy();
  expect(sent.map(([method, url]) => method + url)).toEqual(["delete/a", "delete/b"]);
});

test("copies from another person, with a warning about the own set", async () => {
  copyStatus = 404;
  openApp("/user/shopping-categories");
  await press(t("home.shopping.copy-categories"));
  const form = await dialog();
  expect(await form.findByText(t("home.shopping.copy-categories-warning"))).toBeTruthy();
  await pick(t("home.shopping.copy-person"), "jan", form);
  await press(t("home.shopping.copy-action"), form);
  expect(await form.findByText(t("home.shopping.copy-categories-none"))).toBeTruthy();
  copyStatus = 200;
  await press(t("home.shopping.copy-action"), form);
  expect(await screen.findByRole("link", { name: /^Copied/ })).toBeTruthy();
});

test("shows every product once and changes its category there and back", async () => {
  openApp("/user/shopping-products");
  expect((await select("Milk")).value).toBe("Aisle");
  expect((await select("balloons")).value).toBe("");
  expect(screen.getByText(t("home.crud.count", 4))).toBeTruthy();

  await pick(t("home.shopping.category-show"), t("home.shopping.other"));
  await waitFor(() => expect(screen.queryByText("Milk")).toBeNull());
  await pick(t("home.shopping.category-of", { name: "Gizmo" }), "Party");
  await waitFor(() => expect(sent).toEqual([["put", "/rules", { phrase: "gizmo", categoryId: "b" }]]));
  // It stays in sight, although it is no longer without a category
  expect((await select("Gizmo")).value).toBe("Party");
  expect(await screen.findByText(t("home.shopping.category-yours"))).toBeTruthy();

  await pick(t("home.shopping.category-of", { name: "Gizmo" }), t("home.shopping.category-auto"));
  await waitFor(() => expect(sent.at(-1).slice(0, 2)).toEqual(["delete", "/rules/r1"]));
  await waitFor(async () => expect((await select("Gizmo")).value).toBe(""));
});

test("adds a product that the app does not know", async () => {
  openApp("/user/shopping-products");
  await press(t("home.shopping.product-add"));
  const form = await dialog();
  await userEvent.type(form.getByLabelText(new RegExp(`^${t("home.shopping.product-name")}`)), "2 kg Confetti");
  await pick(new RegExp(`^${t("home.shopping.category")}`), "Party", form);
  await press(t("general.save"), form);
  expect((await select("confetti")).value).toBe("Party");
  await waitFor(() => expect(sent[0]).toEqual(["put", "/rules", { phrase: "confetti", categoryId: "b" }]));
});

test("without own categories the list of products offers to turn them on", async () => {
  set = { categories: [], rules: [] };
  openApp("/user/shopping-products");
  expect(await screen.findByText(t("home.shopping.products-need-categories"))).toBeTruthy();
});

test("edits all products of a category in one field", async () => {
  set.rules = [{ id: "r1", phrase: "gizmo", categoryId: "a" }];
  openApp("/user/shopping-categories");
  await waitFor(() => expect(screen.getByRole("link", { name: /^Aisle/ }).textContent).toContain(t("home.shopping.category-size", 3)));
  await userEvent.click(screen.getByRole("link", { name: /^Aisle/ }));
  const field = await screen.findByRole("textbox", { name: t("home.shopping.contents") });
  expect(field.value).toBe("butter\nGizmo\nMilk");
  await userEvent.clear(field);
  await userEvent.type(field, "balloons\nbutter\nconfetti");
  await press(t("general.save"));
  expect(screen.getByText(t("home.shopping.contents-target-missing"))).toBeTruthy();
  expect(sent).toEqual([]);

  await pick(new RegExp(`^${t("home.shopping.contents-target").replace("?", "")}`), "Party");
  await press(t("general.save"));
  await waitFor(() => expect(sent.map(([method, url, body]) => [method + url, body?.phrase, body?.categoryId])).toEqual([
    ["delete/rules/r1", undefined, undefined], ["put/rules", "balloons", "a"], ["put/rules", "confetti", "a"], ["put/rules", "milk", "b"],
  ]));
  expect(await screen.findByRole("link", { name: /^Party/ })).toBeTruthy();
});
