const ORIGIN = "http://mealie.invalid";

/**
 * Tells if an address from the URL is a path inside the app.
 *
 * The browser's own parser decides, because it also reads "//evil.com", "/\evil.com" and a slash
 * followed by a tab as another server.
 */
export function isSafeRedirectTarget(target) {
  return !!target && target.startsWith("/") && URL.canParse(target, ORIGIN) && new URL(target, ORIGIN).origin === ORIGIN;
}
