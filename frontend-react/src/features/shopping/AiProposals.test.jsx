import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test } from "vitest";
import { queryClient } from "../../app/queryClient.js";
import { startSession } from "../../app/session.js";
import { t } from "../../i18n/i18n.js";
import { openApp } from "../../test/app.jsx";
import { fakeServer, makeToken, setCookie } from "../../test/server.js";

const CATEGORIES = "/api/households/shopping/categories";
const ITEMS = "/api/households/shopping/items";
const HOME = { id: "home", name: "Home", color: "#111111", position: 0, department: null, labelId: null }; // token-check-ignore
const GARDEN = { ...HOME, id: "garden", name: "Garden", position: 1 };
const WAIT = { timeout: 4000 };
let set;
let items;
let foods;
let answers;
let status;
let sent;
let canOrganize;

const product = (id, name, more) => ({ id, food: { id: `food-${id}`, name }, foodId: `food-${id}`, note: "", quantity: 0, checked: false, position: 0, ...more });

/** `answers` is what the AI says: { phrase: [categoryId, name] }. `status` is the answer of the server about the AI. */
beforeEach(() => {
  queryClient.clear();
  localStorage.clear();
  setCookie(makeToken("u1"));
  startSession();
  set = { categories: [HOME, GARDEN], rules: [], guesses: [], hasAiKey: true };
  items = [product("a", "gizmoz"), product("b", "blorf")];
  foods = items.map(({ food }) => food);
  answers = { gizmoz: ["home", "gizmo"], blorf: ["garden", null] };
  status = 200;
  sent = [];
  canOrganize = true;
  fakeServer(({ method, url, data }) => {
    const body = data ? JSON.parse(data) : null;
    if (url === "/api/users/self") return [200, { id: "u1", username: "anna", groupSlug: "home", canOrganize }];
    if (method !== "get") sent.push([method, url, body]);
    if (url.startsWith(CATEGORIES)) {
      if (url.endsWith("/guesses")) {
        if (status !== 200) return [status];
        const news = body.phrases.map(phrase => ({ id: `g-${phrase}`, phrase, categoryId: answers[phrase]?.[0] ?? null, name: answers[phrase]?.[1] ?? null }));
        set = { ...set, guesses: [...set.guesses, ...news] };
      }
      else if (url.includes("/guesses/")) set = { ...set, guesses: set.guesses.map(guess => (url.endsWith(guess.id) ? { ...guess, categoryId: null } : guess)) };
      else if (url.endsWith("/rules")) set = { ...set, rules: [...set.rules, { ...body, id: body.phrase }] };
      else if (url.endsWith("/ai-key")) {
        if (status !== 200) return [status];
        set = { ...set, hasAiKey: method === "put" };
      }
      return [200, set];
    }
    if (url.startsWith("/api/foods")) {
      if (method === "put") foods = foods.map(food => (food.id === body.id ? body : food));
      return [200, method === "get" ? { items: foods } : body];
    }
    if (url === "/api/households/shopping/lists/l1") return [200, { id: "l1", name: "Shop", listItems: items, labelSettings: [], recipeReferences: [] }];
    if (url.startsWith(ITEMS)) {
      const item = items.find(({ id }) => url.endsWith(id));
      if (method === "put") items = items.map(other => (other === item ? body : other));
      return item ? [200, item] : [200, { items }];
    }
    return [200, { items: [] }];
  });
});

const panel = async () => within(await screen.findByRole("region", { name: t("home.shopping.ai-proposals") }, WAIT));
const press = (name, where = screen) => userEvent.click(where.getByRole("button", { name }));
const questions = () => sent.filter(([, url]) => url.endsWith("/guesses")).map(([, , { phrases }]) => phrases);
const savedRules = () => set.rules.map(({ phrase, categoryId }) => [phrase, categoryId]);
const groupOf = name => within(screen.getByRole("checkbox", { name: new RegExp(name) }).closest("section")).getByRole("heading").textContent;

test("asks once about unknown products, and an accepted category is remembered", async () => {
  items = [...items, product("milk", "milk"), product("old", "sprocket", { checked: true })];
  set = { ...set, rules: [{ id: "r", phrase: "milk", categoryId: "home" }] };
  openApp("/shopping-lists/l1");
  const proposals = await panel();
  expect(questions()).toEqual([["gizmoz", "blorf"]]);
  // The product is in its category at once, and the decision makes it permanent
  expect(groupOf("blorf")).toBe("Garden");

  await userEvent.click(proposals.getByRole("combobox", { name: t("home.shopping.category-of", { name: "blorf" }) }));
  await userEvent.click(await screen.findByRole("option", { name: "Home" }));
  await press(t("home.shopping.ai-accept-name", { name: "blorf" }), proposals);
  await waitFor(() => expect(savedRules()).toContainEqual(["blorf", "home"]));
  expect(groupOf("blorf")).toBe("Home");
  expect(proposals.queryByRole("combobox", { name: t("home.shopping.category-of", { name: "blorf" }) })).toBeNull();
  expect(proposals.getByRole("combobox", { name: t("home.shopping.category-of", { name: "gizmoz" }) })).toBeTruthy();
});

test("accepts everything and corrects the names", async () => {
  openApp("/shopping-lists/l1");
  await press(t("home.shopping.ai-accept-all", 2), await panel());
  await waitFor(() => expect(savedRules()).toEqual([["gizmoz", "home"], ["gizmo", "home"], ["blorf", "garden"]]));
  await waitFor(() => expect(foods[0]).toEqual({ id: "food-a", name: "gizmo", aliases: [{ name: "gizmoz" }] }));
  expect(screen.queryByRole("region", { name: t("home.shopping.ai-proposals") })).toBeNull();
});

test("uses the product that already has the corrected name", async () => {
  foods = [...foods, { id: "right", name: "Gizmo" }];
  openApp("/shopping-lists/l1");
  const proposals = await panel();
  await press(t("home.shopping.ai-accept-name", { name: "gizmoz" }), proposals);
  await waitFor(() => expect(items[0]).toMatchObject({ foodId: "right", food: { name: "Gizmo" } }));
  expect(foods[0].name).toBe("gizmoz");
  await waitFor(() => expect(foods.at(-1).aliases).toEqual([{ name: "gizmoz" }]));
});

test("keeps the name when the user wants it, or may not change products", async () => {
  openApp("/shopping-lists/l1");
  const proposals = await panel();
  await userEvent.click(proposals.getByRole("checkbox", { name: t("home.shopping.ai-correct-name", { name: "gizmo" }) }));
  await press(t("home.shopping.ai-accept-name", { name: "gizmoz" }), proposals);
  await waitFor(() => expect(savedRules()).toEqual([["gizmoz", "home"]]));
  expect(foods[0].name).toBe("gizmoz");
});

test("does not offer a new name without the right to change products", async () => {
  canOrganize = false;
  openApp("/shopping-lists/l1");
  const proposals = await panel();
  expect(proposals.queryByRole("checkbox")).toBeNull();
});

test("a refused category leaves the product without one, and nobody asks again", async () => {
  openApp("/shopping-lists/l1");
  await press(t("home.shopping.ai-refuse-name", { name: "blorf" }), await panel());
  await waitFor(() => expect(groupOf("blorf")).toBe(t("home.shopping.other")));
  expect(savedRules()).toEqual([]);
  expect(questions()).toHaveLength(1);
});

test("without a key nobody asks", async () => {
  set = { ...set, hasAiKey: false };
  openApp("/shopping-lists/l1");
  await screen.findByRole("checkbox", { name: /blorf/ });
  await new Promise(resolve => setTimeout(resolve, 2300));
  expect(questions()).toEqual([]);
});

test("says that the service refuses the key", async () => {
  status = 400;
  openApp("/shopping-lists/l1");
  expect((await screen.findByRole("link", { name: t("home.shopping.ai-key-open") }, WAIT)).getAttribute("href")).toBe("/user/shopping-categories");
  expect(questions()).toHaveLength(1);
});

test("saves the key and deletes it", async () => {
  set = { ...set, hasAiKey: false };
  status = 400;
  openApp("/user/shopping-categories");
  const field = await screen.findByLabelText(t("home.shopping.ai-key"));
  const form = within(field.closest("form"));
  await userEvent.type(field, "secret ");
  await press(t("general.save"), form);
  expect(await form.findByText(t("home.shopping.ai-key-wrong"))).toBeTruthy();

  status = 200;
  await press(t("general.save"), form);
  expect(await screen.findByText(t("home.shopping.ai-key-saved"))).toBeTruthy();
  expect(sent.at(-1)).toEqual(["put", `${CATEGORIES}/ai-key`, { apiKey: "secret" }]);
  // The copy on the device must not have it
  expect(JSON.stringify({ ...localStorage })).not.toContain("secret");

  await press(t("home.shopping.ai-key-remove"));
  await press(t("general.delete"), within(await screen.findByRole("dialog")));
  expect(await screen.findByLabelText(t("home.shopping.ai-key"))).toBeTruthy();
});
