import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test } from "vitest";
import { t } from "../i18n/i18n.js";
import { removeToken } from "../lib/token.js";
import { openApp } from "../test/app.jsx";
import { fakeServer, makeToken, setCookie } from "../test/server.js";
import { queryClient } from "./queryClient.js";
import { startSession } from "./session.js";

const INFO = { allowPasswordLogin: true, enableOidc: false, oidcProviderName: "Pocket ID" };
const EMPTY_PAGE = { page: 1, total_pages: 1, total: 0, items: [] };

/** A server with one user, whose password is "right". */
const server = (info = INFO) => fakeServer(({ url, data }) => {
  if (url === "/api/app/about") return [200, info];
  if (url === "/api/users/self") return [200, { username: "anna", groupSlug: "home" }];
  if (url === "/api/auth/token") {
    if (data.get("password") !== "right") return [401];
    const token = makeToken("anna");
    setCookie(token);
    return [200, { access_token: token }];
  }
  if (url.startsWith("/api/auth/oauth/callback")) {
    if (!url.includes("code=good")) return [401];
    const token = makeToken("anna");
    setCookie(token);
    return [200, { access_token: token }];
  }
  if (url === "/api/auth/logout") return [200, {}];
  // The group is private
  if (url.startsWith("/api/explore/")) return [404];
  return [200, EMPTY_PAGE];
});

async function logIn(password) {
  await userEvent.type(await screen.findByLabelText(t("user.email-or-username")), "anna");
  await userEvent.type(screen.getByLabelText(t("user.password")), password);
  await userEvent.click(screen.getByRole("button", { name: t("home.login.submit") }));
}

beforeEach(() => {
  queryClient.clear();
  sessionStorage.clear();
  removeToken();
  startSession();
});

test("login leads back to the page that asked for it", async () => {
  server();
  const router = openApp("/shopping-lists");
  await logIn("right");
  expect(await screen.findByRole("heading", { name: t("home.nav.shopping") })).toBeTruthy();
  expect(router.state.location.pathname).toBe("/shopping-lists");
});

test("a wrong password shows an error and keeps the form", async () => {
  server();
  openApp("/login");
  await logIn("wrong");
  expect((await screen.findByRole("alert")).textContent).toBe(t("home.login.wrong"));
});

test("login ignores a redirect to another site", async () => {
  server();
  const router = openApp("/login?redirect=//evil.example");
  await logIn("right");
  await screen.findByRole("heading", { name: t("home.nav.recipes") });
  expect(router.state.location.pathname).toBe("/g/home");
});

test("the page shows only the ways to sign in that the server allows", async () => {
  server({ ...INFO, allowPasswordLogin: false, enableOidc: true });
  openApp("/login");
  expect(await screen.findByRole("button", { name: t("home.login.with", { provider: "Pocket ID" }) })).toBeTruthy();
  expect(screen.queryByLabelText(t("user.password"))).toBeNull();
});

test("sign-out returns to the login page", async () => {
  server();
  openApp("/");
  await logIn("right");
  await userEvent.click(await screen.findByRole("button", { name: t("home.account", { name: "anna" }) }));
  await userEvent.click(await screen.findByText(t("user.logout")));
  expect(await screen.findByLabelText(t("user.password"))).toBeTruthy();
});

test("the way back from the other service opens the page that people wanted", async () => {
  sessionStorage.setItem("mealie.service-login", JSON.stringify({ remember: false, redirect: "/shopping-lists" }));
  const calls = server({ ...INFO, enableOidc: true });
  const router = openApp("/login?code=good&state=1");
  expect(await screen.findByRole("heading", { name: t("home.nav.shopping") })).toBeTruthy();
  expect(router.state.location.pathname).toBe("/shopping-lists");
  // The code works only once
  expect(calls.filter(call => call.includes("callback"))).toEqual(["get /api/auth/oauth/callback?code=good&state=1"]);
  // Without "remember me" the session ends with the browser, and sign-out removes the mark
  expect(document.cookie).toContain("mealie.until_close=1");
  removeToken();
  expect(document.cookie).not.toContain("mealie.until_close");
});

test.each([
  ["?code=stranger&state=1", "home.login.service-refused"],
  ["?error=access_denied", "home.login.service-cancelled"],
  ["?error=server_error", "home.login.service-failed"],
])("a login at the other service that fails says why: %s", async (search, text) => {
  server({ ...INFO, enableOidc: true, oidcRedirect: true });
  const router = openApp(`/login${search}`);
  expect((await screen.findByRole("alert")).textContent).toBe(t(text));
  // Stays here, also when the server sends people straight to the other service
  expect(screen.getByLabelText(t("user.password"))).toBeTruthy();
  expect(router.state.location.search).toBe("?direct=1");
});
