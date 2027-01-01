const COOKIE = "mealie.access_token";

/** The session token. The server sets this cookie, the app only reads and removes it. */
export function readToken() {
  const value = document.cookie.split("; ").find(part => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  return value ? decodeURIComponent(value) : null;
}

export function removeToken() {
  // In a frame the server sets a partitioned cookie, and only the same attributes remove it
  const secure = window.location.protocol === "https:";
  const embedded = secure && window.self !== window.top;
  document.cookie = `${COOKIE}=; Path=/; Max-Age=0; SameSite=${embedded ? "None" : "Lax"}${secure ? "; Secure" : ""}${embedded ? "; Partitioned" : ""}`;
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
