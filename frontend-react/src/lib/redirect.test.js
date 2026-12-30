import { expect, test } from "vitest";
import { isSafeRedirectTarget } from "./redirect.js";

test("accepts a path inside the app", () => expect(isSafeRedirectTarget("/g/home/r/soup?cook=1")).toBe(true));

test.each(["//evil.com", "/\\evil.com", "\\\\evil.com", "/\t/evil.com", "https://evil.com", "javascript:alert(1)", "", null, undefined])(
  "rejects %j",
  target => expect(isSafeRedirectTarget(target)).toBe(false),
);
