import { beforeEach, expect, test, vi } from "vitest";
import { http } from "../api/http.js";
import { readToken } from "../lib/token.js";
import { fakeServer, makeToken, setCookie } from "../test/server.js";
import { queryClient } from "./queryClient.js";
import { signOut, startSession } from "./session.js";

const OLD = makeToken("anna", { id: 1 });
const FRESH = makeToken("anna", { id: 2 });

beforeEach(() => {
  setCookie(OLD);
  startSession();
  queryClient.setQueryData(["recipes"], "private data");
});

/** A server that accepts only the fresh token and gives it out on a refresh. */
const expiringServer = () => fakeServer(({ url, token }) => {
  if (url === "/api/auth/refresh") {
    setCookie(FRESH);
    return [200, { access_token: FRESH }];
  }
  return token === FRESH ? [200, "ok"] : [401];
});

test("requests that fail together share one refresh and are sent again", async () => {
  const calls = expiringServer();
  const answers = await Promise.all(["/api/a", "/api/b", "/api/c"].map(url => http.get(url)));
  expect(answers.map(({ data }) => data)).toEqual(["ok", "ok", "ok"]);
  expect(calls.filter(call => call === "post /api/auth/refresh")).toHaveLength(1);
  expect(queryClient.getQueryData(["recipes"])).toBe("private data");
});

test("a refused refresh ends the session and removes the data", async () => {
  fakeServer(() => [401]);
  await expect(http.get("/api/a")).rejects.toThrow();
  expect(readToken()).toBeNull();
  expect(queryClient.getQueryData(["recipes"])).toBeUndefined();
});

test("a second 401 ends the session instead of a loop", async () => {
  const calls = fakeServer(({ url }) => {
    if (url !== "/api/auth/refresh") return [401];
    setCookie(FRESH);
    return [200, { access_token: FRESH }];
  });
  await expect(http.get("/api/a")).rejects.toThrow();
  expect(calls).toEqual(["get /api/a", "post /api/auth/refresh", "get /api/a"]);
  expect(readToken()).toBeNull();
});

test("a session from an earlier visit starts again when the app opens, a new one does not", async () => {
  const calls = expiringServer();
  window.dispatchEvent(new Event("focus"));
  expect(calls).toEqual([]);
  setCookie(makeToken("anna", { age: 2 * 3600 }));
  window.dispatchEvent(new Event("focus"));
  await vi.waitFor(() => expect(readToken()).toBe(FRESH));
  expect(calls).toEqual(["post /api/auth/refresh"]);
  expect(queryClient.getQueryData(["recipes"])).toBe("private data");
});

test("a lost connection during a refresh keeps the session", async () => {
  fakeServer(({ url }) => (url === "/api/auth/refresh" ? [0] : [401]));
  await expect(http.get("/api/a")).rejects.toThrow("Network Error");
  expect(readToken()).toBe(OLD);
});

test("a server error after the refresh does not end the session", async () => {
  fakeServer(({ url, token }) => {
    if (url === "/api/auth/refresh") {
      setCookie(FRESH);
      return [200, { access_token: FRESH }];
    }
    return token === FRESH ? [500] : [401];
  });
  await expect(http.get("/api/a")).rejects.toMatchObject({ response: { status: 500 } });
  expect(readToken()).toBe(FRESH);
});

test("sign-out clears the cookie and the data, also without a connection", async () => {
  fakeServer(() => [0]);
  await signOut();
  expect(readToken()).toBeNull();
  expect(queryClient.getQueryData(["recipes"])).toBeUndefined();
});

test("another user from a different tab does not see the data of the previous one", () => {
  setCookie(makeToken("piotr"));
  window.dispatchEvent(new Event("focus"));
  expect(queryClient.getQueryData(["recipes"])).toBeUndefined();
});
