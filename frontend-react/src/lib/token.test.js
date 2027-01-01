import { afterEach, expect, test } from "vitest";
import { makeToken, setCookie } from "../test/server.js";
import { nextRefreshDelay, readClaims, readToken, removeToken } from "./token.js";

const HOUR = 3_600_000;

afterEach(removeToken);

test("reads and removes the session cookie", () => {
  document.cookie = "other.mealie.access_token=no";
  expect(readToken()).toBeNull();
  setCookie(encodeURIComponent("a.b+c/d"));
  expect(readToken()).toBe("a.b+c/d");
  removeToken();
  expect(readToken()).toBeNull();
});

test("reads claims, and gives an empty object for a broken token", () => {
  expect(readClaims(makeToken("anna")).sub).toBe("anna");
  expect(["", "not-a-jwt", "header.@@@.signature"].map(readClaims)).toEqual([{}, {}, {}]);
});

test("refreshes after 60% of the remaining time", () => {
  expect(nextRefreshDelay(10 * HOUR, 0)).toBe(6 * HOUR);
  expect(nextRefreshDelay(10 * HOUR, 1)).toBe(6 * HOUR + 30_000);
});

test("keeps the delay between 30 seconds and the setTimeout limit", () => {
  expect(nextRefreshDelay(10_000, 0)).toBe(30_000);
  expect(nextRefreshDelay(400 * 24 * HOUR, 1)).toBe(2 ** 31 - 1);
});

test("gives null for an expired token or one without a date", () => {
  expect([0, -HOUR, NaN].map(time => nextRefreshDelay(time))).toEqual([null, null, null]);
});
