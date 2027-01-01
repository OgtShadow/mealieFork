import { screen } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";
import { t } from "../i18n/i18n.js";
import { openApp } from "../test/app.jsx";
import { fakeServer } from "../test/server.js";
import { queryClient } from "./queryClient.js";
import { startSession } from "./session.js";

const RECIPE = {
  id: "1", slug: "pasta", name: "Pasta", recipeServings: 2, recipeCategory: [], tags: [{ id: "t", name: "Quick" }], tools: [], notes: [],
  recipeIngredient: [{ referenceId: "a", quantity: 1, referencedRecipe: { name: "Sauce", slug: "sauce" } }], recipeInstructions: [],
};
const PAGE = { page: 1, total_pages: 1, total: 1, items: [RECIPE] };
let calls;

const server = answer => fakeServer(({ url }) => (url.startsWith("/api/app") ? [200, {}] : answer(url)));

beforeEach(() => {
  queryClient.clear();
  document.cookie = "mealie.access_token=; Path=/; Max-Age=0";
  startSession();
});

test("a guest browses a public group without the parts that need an account", async () => {
  calls = server(url => [200, url.endsWith("/recipes/pasta") ? RECIPE : PAGE]);
  openApp("/g/home/r/pasta");
  expect(await screen.findByRole("heading", { level: 1, name: "Pasta" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Sauce" })).toBeTruthy();
  expect(screen.queryByRole("navigation")).toBeNull();
  expect(screen.queryByRole("button", { name: t("home.recipe.add") })).toBeNull();
  expect(screen.getByRole("link", { name: t("home.login.submit") }).getAttribute("href")).toBe("/login?redirect=%2Fg%2Fhome%2Fr%2Fpasta");
  expect(calls.filter(call => !/explore|app/.test(call))).toEqual([]);
});

test("a private group sends a guest to the login page", async () => {
  server(() => [404]);
  const router = openApp("/g/home?tags=t");
  await screen.findByRole("button", { name: t("home.login.submit") }).catch(() => {});
  expect(router.state.location.pathname + router.state.location.search).toBe("/login?redirect=%2Fg%2Fhome%3Ftags%3Dt");
});

test("a shared link shows only its recipe", async () => {
  calls = server(() => [200, RECIPE]);
  openApp("/g/home/shared/r/abc");
  expect(await screen.findByRole("heading", { level: 1, name: "Pasta" })).toBeTruthy();
  expect(calls).toContain("get /api/recipes/shared/abc");
  expect(screen.getByText("Sauce").tagName).not.toBe("A");
  expect(screen.queryByText("Quick")).toBeNull();
});

test("an expired link says so", async () => {
  server(() => [404]);
  openApp("/g/home/shared/r/abc");
  expect(await screen.findByText(t("home.share.expired-title"))).toBeTruthy();
});
