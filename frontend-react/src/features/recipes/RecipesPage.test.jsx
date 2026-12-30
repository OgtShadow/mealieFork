import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test } from "vitest";
import { queryClient } from "../../app/queryClient.js";
import { startSession } from "../../app/session.js";
import { t } from "../../i18n/i18n.js";
import { openApp } from "../../test/app.jsx";
import { fakeServer, makeToken, setCookie } from "../../test/server.js";

let calls;
const lastList = () => decodeURIComponent(calls.findLast(call => call.startsWith("get /api/recipes?")) ?? "").replaceAll("+", " ");

beforeEach(() => {
  queryClient.clear();
  localStorage.clear();
  setCookie(makeToken("anna"));
  startSession();
  calls = fakeServer(({ url }) => {
    if (url === "/api/users/self") return [200, { id: "u1", username: "anna", groupSlug: "home" }];
    if (url.endsWith("/ratings")) return [200, { ratings: [] }];
    if (url.startsWith("/api/organizers/tags")) return [200, { items: [{ id: "t1", name: "Quick" }] }];
    return [200, { page: 1, total_pages: 1, total: 0, items: [] }];
  });
});

test("filters go to the address and to the server, and can be cleared", async () => {
  const router = openApp("/g/home");
  await userEvent.click(await screen.findByRole("button", { name: t("home.recipes.filters") }));
  await userEvent.click(screen.getByRole("switch", { name: t("home.recipes.only-favorites") }));
  await userEvent.click(await screen.findByRole("combobox", { name: t("tag.tags") }));
  await userEvent.click(await screen.findByRole("option", { name: "Quick" }));
  expect(router.state.location.search).toBe("?favorites=1&tags=t1");
  await waitFor(() => expect(lastList()).toMatch(/tags=t1.*favorited_by\.id IN \["u1"\]/));
  await userEvent.click(screen.getByRole("button", { name: t("home.recipes.clear-filters") }));
  expect(router.state.location.search).toBe("");
});

test("an old saved link still filters", async () => {
  openApp("/g/home?tags=t1&requireAllTags=true&queryFilter=rating >= 4");
  await waitFor(() => expect(lastList()).toMatch(/requireAllTags=true/));
  expect(lastList()).toMatch(/queryFilter=rating >= 4/);
  expect(screen.getByRole("button", { name: t("home.recipes.filters-active", { n: 2 }) })).toBeTruthy();
});
