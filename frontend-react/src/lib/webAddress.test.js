import { expect, test } from "vitest";
import { findWebAddress, isWebAddress } from "./webAddress.js";

test("finds the address in a shared text", () => {
  expect(findWebAddress("Zupa dyniowa https://example.com/zupa?id=1 polecam")).toBe("https://example.com/zupa?id=1");
  expect([findWebAddress("Zupa"), findWebAddress(null)]).toEqual(["", ""]);
});

test.each([["https://example.com", true], [" http://example.com/a ", true], ["example.com", false], ["javascript:alert(1)", false], ["", false]])(
  "%j is a web address: %s", (text, expected) => expect(isWebAddress(text)).toBe(expected));
