import { MantineProvider } from "@mantine/core";
import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { beforeEach, expect, test } from "vitest";
import { t } from "../i18n/i18n.js";
import { removeToken } from "../lib/token.js";
import { theme } from "../theme/theme.js";
import { fakeServer, makeToken, setCookie } from "../test/server.js";
import { queryClient } from "./queryClient.js";
import { routes } from "./router.jsx";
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
  if (url === "/api/auth/logout") return [200, {}];
  return [200, EMPTY_PAGE];
});

function open(address) {
  const router = createMemoryRouter(routes, { initialEntries: [address] });
  render(
    <MantineProvider theme={theme}>
      <QueryClientProvider client={queryClient}><RouterProvider router={router} /></QueryClientProvider>
    </MantineProvider>,
  );
  return router;
}

async function logIn(password) {
  await userEvent.type(await screen.findByLabelText(t("user.email-or-username")), "anna");
  await userEvent.type(screen.getByLabelText(t("user.password")), password);
  await userEvent.click(screen.getByRole("button", { name: t("home.login.submit") }));
}

beforeEach(() => {
  queryClient.clear();
  removeToken();
  startSession();
});

test("login leads back to the page that asked for it", async () => {
  server();
  const router = open("/shopping-lists");
  await logIn("right");
  expect(await screen.findByRole("heading", { name: t("home.nav.shopping") })).toBeTruthy();
  expect(router.state.location.pathname).toBe("/shopping-lists");
});

test("a wrong password shows an error and keeps the form", async () => {
  server();
  open("/login");
  await logIn("wrong");
  expect((await screen.findByRole("alert")).textContent).toBe(t("home.login.wrong"));
});

test("login ignores a redirect to another site", async () => {
  server();
  const router = open("/login?redirect=//evil.example");
  await logIn("right");
  await screen.findByRole("heading", { name: t("home.nav.recipes") });
  expect(router.state.location.pathname).toBe("/g/home");
});

test("the page shows only the ways to sign in that the server allows", async () => {
  server({ ...INFO, allowPasswordLogin: false, enableOidc: true });
  open("/login");
  expect(await screen.findByText(/Pocket ID/)).toBeTruthy();
  expect(screen.queryByLabelText(t("user.password"))).toBeNull();
});

test("sign-out returns to the login page", async () => {
  server();
  open("/");
  await logIn("right");
  await userEvent.click(await screen.findByRole("button", { name: t("home.account", { name: "anna" }) }));
  await userEvent.click(await screen.findByText(t("user.logout")));
  expect(await screen.findByLabelText(t("user.password"))).toBeTruthy();
});
