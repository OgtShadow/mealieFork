import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test } from "vitest";
import { queryClient } from "../../app/queryClient.js";
import { startSession } from "../../app/session.js";
import { t } from "../../i18n/i18n.js";
import { openApp } from "../../test/app.jsx";
import { fakeServer, makeToken, setCookie } from "../../test/server.js";

const RECIPE = {
  id: "1", slug: "pasta", name: "Pasta", description: "**Good**<script>x</script>", recipeServings: 2, recipeYieldQuantity: 0,
  recipeCategory: [], tags: [{ id: "t1", name: "Quick" }], tools: [], notes: [], rating: null, orgURL: "javascript:alert(1)",
  recipeIngredient: [
    { referenceId: "a", quantity: 1, food: { name: "tomato", pluralName: "tomatoes" } },
    { referenceId: "b", title: "Sauce", quantity: 0, note: "salt" },
  ],
  recipeInstructions: [
    { id: "s1", text: "Chop.", ingredientReferences: [{ referenceId: "a" }] },
    { id: "s2", text: "Cook." },
  ],
};
let ratings;
let calls;
let sent;

beforeEach(() => {
  queryClient.clear();
  sessionStorage.clear();
  setCookie(makeToken("anna"));
  startSession();
  ratings = [200, { ratings: [{ recipeId: "1", rating: 4, isFavorite: false }] }];
  sent = [];
  calls = fakeServer(({ method, url, data }) => {
    if (method !== "get" && data) sent.push([url, JSON.parse(data)]);
    if (url.endsWith("/comments")) return [200, []];
    if (url === "/api/users/self") return [200, { id: "anna", username: "anna", groupSlug: "home" }];
    if (url === "/api/recipes/pasta") return [200, RECIPE];
    if (method === "get" && url.endsWith("/ratings")) return ratings;
    if (url.includes("/favorites/")) return [500];
    return [200, {}];
  });
});

test("shows the text formatted, but without scripts and dangerous links", async () => {
  openApp("/g/home/r/pasta");
  expect((await screen.findByText("Good")).tagName).toBe("STRONG");
  expect(document.querySelector("main script")).toBeNull();
  expect(document.querySelector("main [href^=javascript]")).toBeNull();
  expect(screen.getByRole("link", { name: "Quick" }).getAttribute("href")).toBe("/g/home?tags=t1");
});

test("scales the ingredients", async () => {
  openApp("/g/home/r/pasta");
  expect(await screen.findByText("tomato")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: t("home.recipe.more") }));
  expect(screen.getByText("1 1/2")).toBeTruthy();
  expect(screen.getByText("tomatoes")).toBeTruthy();
});

test("cook mode shows the needed ingredients, folds finished steps and forgets them at the end", async () => {
  openApp("/g/home/r/pasta?cook=true");
  const steps = await screen.findByRole("region", { name: t("recipe.instructions") });
  expect(within(steps).getByText("tomato")).toBeTruthy();
  const first = within(steps).getByRole("checkbox", { name: t("home.recipe.step", { n: 1 }) });
  await userEvent.click(first);
  expect(first.checked).toBe(true);
  expect(within(steps).queryByText("Chop.")).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: t("home.recipe.stop-cooking") }));
  await userEvent.click(screen.getByRole("button", { name: t("home.recipe.cook") }));
  expect(screen.getByText("Chop.")).toBeTruthy();
});

test("an old link with cook=false opens the normal view", async () => {
  openApp("/g/home/r/pasta?cook=false");
  expect(await screen.findByRole("button", { name: t("home.recipe.cook") })).toBeTruthy();
});

test("a rejected favorite goes back and says so", async () => {
  openApp("/g/home/r/pasta");
  expect((await screen.findByRole("radio", { name: t("home.recipe.stars", 4) })).checked).toBe(true);
  await userEvent.click(screen.getByRole("button", { name: t("recipe.add-to-favorites") }));
  expect(await screen.findByText(t("home.recipe.save-failed"))).toBeTruthy();
  expect(screen.getByRole("button", { name: t("recipe.add-to-favorites") })).toBeTruthy();
  expect(calls).toContain("post /api/users/anna/favorites/pasta");
});

test("writes down that somebody cooked the recipe", async () => {
  openApp("/g/home/r/pasta");
  await userEvent.click(await screen.findByRole("button", { name: t("home.plan.actions", { name: "Pasta" }) }));
  await userEvent.click(await screen.findByRole("menuitem", { name: t("home.history.add") }));
  const dialog = await screen.findByRole("dialog");
  await userEvent.type(within(dialog).getByRole("textbox", { name: t("home.history.message") }), "Less salt");
  await userEvent.click(within(dialog).getByRole("button", { name: t("general.save") }));
  await waitFor(() => expect(sent).toHaveLength(2));
  expect(sent[0]).toMatchObject(["/api/recipes/timeline/events", { recipeId: "1", eventType: "comment", eventMessage: "Less salt" }]);
  expect(sent[1]).toEqual(["/api/recipes/pasta/last-made", { timestamp: sent[0][1].timestamp }]);
});
