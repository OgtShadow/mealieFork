import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test } from "vitest";
import { queryClient } from "../../../app/queryClient.js";
import { startSession } from "../../../app/session.js";
import { t } from "../../../i18n/i18n.js";
import { openApp } from "../../../test/app.jsx";
import { fakeServer, makeToken, setCookie } from "../../../test/server.js";

const RECIPE = {
  id: "1", slug: "soup", name: "Soup", userId: "anna", groupId: "g", householdId: "h", recipeServings: 2, recipeYieldQuantity: 0,
  recipeCategory: [], tags: [], tools: [], notes: [], assets: [], settings: {}, nutrition: {},
  recipeIngredient: [{ referenceId: "a", quantity: 0, note: "2 cups water" }],
  recipeInstructions: [{ id: "s1", text: "Boil.", ingredientReferences: [] }],
};
const list = items => [200, { items, page: 1, total_pages: 1, total: items.length }];
let user;
let foods;
let saved;
let created;

beforeEach(() => {
  queryClient.clear();
  setCookie(makeToken("anna"));
  startSession();
  user = { id: "anna", username: "anna", groupSlug: "home", groupId: "g", householdId: "h", canOrganize: true };
  foods = [];
  saved = null;
  created = null;
  fakeServer(({ method, url, data }) => {
    const body = typeof data === "string" ? JSON.parse(data) : data;
    if (url === "/api/users/self") return [200, user];
    if (url === "/api/households/h") return [200, { preferences: { lockRecipeEditsFromOtherHouseholds: true } }];
    if (url.endsWith("/comments")) return [200, []];
    if (url.startsWith("/api/foods")) {
      if (method === "get") return list(foods);
      created = body.name;
      foods = [{ id: "f1", name: body.name }];
      return [201, foods[0]];
    }
    if (url.startsWith("/api/parser")) return [200, [{ ingredient: { quantity: 2, unit: null, food: { name: "water" }, note: "" } }]];
    if (method === "put" && url === "/api/recipes/soup") {
      saved = body;
      return [200, { ...RECIPE, ...body, slug: "broth" }];
    }
    if (url === "/api/recipes/soup") return saved ? [404] : [200, RECIPE];
    if (url === "/api/recipes/broth") return [200, { ...RECIPE, name: "Broth", slug: "broth" }];
    return list([]);
  });
});

test("recognizes the ingredients, creates the new food and opens the new address", async () => {
  openApp("/g/home/r/soup?edit=true");
  await userEvent.click(await screen.findByRole("button", { name: t("home.edit.parse") }));
  expect(await screen.findByDisplayValue("water")).toBeTruthy();
  const name = screen.getByRole("textbox", { name: t("recipe.recipe-name") });
  await userEvent.clear(name);
  await userEvent.type(name, "Broth");
  await userEvent.click(screen.getByRole("button", { name: t("general.save") }));
  expect(await screen.findByRole("heading", { level: 1, name: "Broth" })).toBeTruthy();
  expect(created).toBe("water");
  expect(saved.recipeIngredient[0]).toMatchObject({ quantity: 2, food: { id: "f1" }, note: "" });
});

test("does not save a wrong form and shows where the mistake is", async () => {
  openApp("/g/home/r/soup?edit=true");
  const quantity = within(await screen.findByRole("group", { name: "2 cups water" })).getByRole("textbox", { name: t("home.shopping.quantity") });
  await userEvent.type(quantity, "some");
  await userEvent.click(screen.getByRole("button", { name: t("general.save") }));
  await waitFor(() => expect(document.activeElement).toBe(quantity));
  expect(saved).toBeNull();
});

test("says which new names people may not add", async () => {
  user = { ...user, canOrganize: false };
  openApp("/g/home/r/soup?edit=true");
  await userEvent.click(await screen.findByRole("button", { name: t("home.edit.parse") }));
  await screen.findByDisplayValue("water");
  await userEvent.click(screen.getByRole("button", { name: t("general.save") }));
  expect(await screen.findByText(t("home.edit.names-not-allowed", { names: "water" }))).toBeTruthy();
  expect(saved).toBeNull();
});

test("asks before it drops the changes", async () => {
  openApp("/g/home/r/soup?edit=true");
  await userEvent.type(await screen.findByRole("textbox", { name: t("recipe.recipe-name") }), "!");
  await userEvent.click(screen.getByRole("button", { name: t("general.cancel") }));
  await userEvent.click(await screen.findByRole("button", { name: t("home.form.leave-action") }));
  expect(await screen.findByRole("button", { name: t("home.recipe.cook") })).toBeTruthy();
});

test("people from another household cannot edit when the household does not allow it", async () => {
  user = { ...user, id: "bob", householdId: "other" };
  openApp("/g/home/r/soup?edit=true");
  expect(await screen.findByText(t("home.edit.not-allowed"))).toBeTruthy();
});
