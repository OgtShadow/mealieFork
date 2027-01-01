const COOKIE = "mealie.access_token";
const UNTIL_CLOSE = "mealie.until_close";

const readCookie = name => document.cookie.split("; ").find(part => part.startsWith(`${name}=`))?.slice(name.length + 1);

/** Without `maxAge` the cookie disappears when the browser closes. */
function writeCookie(name, value, maxAge) {
  // In a frame the server sets a partitioned cookie, and only the same attributes change it
  const secure = window.location.protocol === "https:";
  const embedded = secure && window.self !== window.top;
  document.cookie = `${name}=${value}; Path=/${maxAge === undefined ? "" : `; Max-Age=${maxAge}`}; SameSite=${embedded ? "None" : "Lax"}${secure ? "; Secure" : ""}${embedded ? "; Partitioned" : ""}`;
}

/** The session token. The server sets this cookie, the app only reads, shortens and removes it. */
export function readToken() {
  const value = readCookie(COOKIE);
  return value ? decodeURIComponent(value) : null;
}

export function removeToken() {
  writeCookie(COOKIE, "", 0);
  writeCookie(UNTIL_CLOSE, "", 0);
}

/**
 * Ends the session when the browser closes. For a login at another service only the server's settings decide how long
 * the cookie stays, so the app shortens it here. The mark tells all tabs to do it again after each refresh.
 */
export function forgetOnClose() {
  writeCookie(UNTIL_CLOSE, "1");
  shortenToken();
}

/** Call after the server has set a new cookie. */
export function shortenToken() {
  const value = readCookie(COOKIE);
  if (value && readCookie(UNTIL_CLOSE)) writeCookie(COOKIE, value);
}

/**
 * Reads the claims of a token without a check of the signature, so never use them for permissions.
 * Gives an empty object for a token that cannot be read.
 */
export function readClaims(token) {
  try {
    return JSON.parse(atob(token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/"))) ?? {};
  }
  catch {
    return {};
  }
}

const HOUR_MS = 3_600_000;

/** A token from an earlier visit. A new one starts the whole time of the session again. */
export const isOld = ({ iat }, now = Date.now()) => now - iat * 1000 > HOUR_MS;

const REFRESH_AFTER_FRACTION = 0.6;
/** Keeps a token that is about to expire from starting one refresh after another. */
const MIN_DELAY_MS = 30_000;
/** Spreads the refreshes of several tabs. */
const JITTER_MS = 30_000;
/** setTimeout fires at once when its delay is larger than a signed 32-bit number. */
const MAX_DELAY_MS = 2 ** 31 - 1;

/** How long to wait before a refresh, or null when the token has already expired. */
export function nextRefreshDelay(remainingMs, jitter = Math.random()) {
  if (!(remainingMs > 0)) return null;
  // The jitter must come before the upper limit, or the sum could exceed it
  return Math.min(Math.max(remainingMs * REFRESH_AFTER_FRACTION, MIN_DELAY_MS) + jitter * JITTER_MS, MAX_DELAY_MS);
}
