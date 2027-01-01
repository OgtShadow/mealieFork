import { useSyncExternalStore } from "react";
import { http } from "../api/http.js";
import { clearQueues } from "../api/shoppingQueue.js";
import { forgetOnClose, isOld, nextRefreshDelay, readClaims, readToken, removeToken, shortenToken } from "../lib/token.js";
import { keepOfflineCopy, restoreOfflineCopy } from "./offlineCopy.js";
import { queryClient } from "./queryClient.js";

/** A 401 from these paths must not start a refresh, or the refresh would wait for itself. */
const AUTH_PATHS = "/api/auth/";
const RETRY_DELAY_MS = 60_000;
const MAX_RETRIES = 5;
const SERVICE_LOGIN = "mealie.service-login";

const listeners = new Set();
let token = null;
let timer;
let failedRefreshes = 0;
let refreshing = null;

/** The id of the signed-in user, or null. */
const getUserId = () => (token ? readClaims(token).sub ?? "unknown" : null);

function setToken(next) {
  const previousUser = getUserId();
  token = next;
  scheduleRefresh();
  if (getUserId() === previousUser) return;
  // The next person on this device must not see the data of the previous one
  queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== "app" });
  queryClient.getMutationCache().clear();
  restoreOfflineCopy(queryClient, getUserId());
  listeners.forEach(notify => notify());
}

function endSession() {
  removeToken();
  setToken(null);
}

function scheduleRefresh() {
  clearTimeout(timer);
  const delay = token && nextRefreshDelay(readClaims(token).exp * 1000 - Date.now());
  if (delay) timer = setTimeout(refreshInBackground, delay);
}

async function refreshInBackground() {
  try {
    await refresh();
  }
  catch {
    // The server may be restarting, so try a few more times
    if (!token || failedRefreshes >= MAX_RETRIES) return;
    failedRefreshes += 1;
    clearTimeout(timer);
    timer = setTimeout(refreshInBackground, RETRY_DELAY_MS * failedRefreshes);
  }
}

/** Trades the token for a fresh one. Callers at the same time share one request. */
function refresh() {
  refreshing ??= http.post("/api/auth/refresh")
    .then(({ data }) => {
      failedRefreshes = 0;
      shortenToken();
      // The user may have signed out while the request was on its way
      if (token) setToken(data.access_token);
      else removeToken();
    })
    .catch((error) => {
      if (error.response?.status === 401) endSession();
      throw error;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

/** After a 401, refreshes the token and sends the request once more. */
async function handleUnauthorized(error) {
  const { config, response } = error;
  if (response?.status !== 401 || !config || config.url.startsWith(AUTH_PATHS) || !readToken()) throw error;

  if (config.isReplay) {
    endSession();
    throw error;
  }
  // Another request may have refreshed the token in the meantime
  if (config.headers.get("Authorization") === `Bearer ${readToken()}`) await refresh();
  return http({ ...config, isReplay: true });
}

http.interceptors.response.use(undefined, handleUnauthorized);

/** Takes over a sign-in, sign-out or refresh from another tab, and corrects a timer that slept with the device. */
function syncWithCookie() {
  failedRefreshes = 0;
  setToken(readToken());
  // People open the app for a moment, so the timer alone would let a used session expire
  if (token && isOld(readClaims(token))) void refreshInBackground();
}

/** Call once, before the first render. */
export function startSession() {
  keepOfflineCopy(queryClient, getUserId);
  syncWithCookie();
  window.addEventListener("focus", syncWithCookie);
  window.addEventListener("online", syncWithCookie);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") syncWithCookie();
  });
}

export async function signIn({ username, password, remember }) {
  const form = new FormData();
  form.set("username", username);
  form.set("password", password);
  form.set("remember_me", String(remember));
  const { data } = await http.post("/api/auth/token", form);
  setToken(data.access_token);
}

/** Goes to the other service, such as Google. It comes back to /login with a code in the address. */
export function startServiceLogin({ remember, redirect }) {
  // The page reloads on the way
  sessionStorage.setItem(SERVICE_LOGIN, JSON.stringify({ remember, redirect }));
  window.location.assign(`${import.meta.env.BASE_URL}api/auth/oauth`);
}

const readServiceLogin = () => JSON.parse(sessionStorage.getItem(SERVICE_LOGIN)) ?? {};

/** The page that people wanted before they went to the other service */
export const serviceLoginRedirect = () => readServiceLogin().redirect;

const finished = new Map();

/** Trades the code from the address for a session. A code works once, so a repeated call gets the same answer. */
export function finishServiceLogin(search) {
  if (!finished.has(search)) {
    finished.set(search, http.get(`/api/auth/oauth/callback${search}`).then(({ data }) => {
      if (readServiceLogin().remember === false) forgetOnClose();
      setToken(data.access_token);
    }));
  }
  return finished.get(search);
}

let signedOut = false;
/** True after a sign-out on this page. The login page must not sign the person in again on its own. */
export const hasSignedOut = () => signedOut;

/** Ends the session here even when the server does not answer. */
export async function signOut() {
  let redirectUrl;
  try {
    const { data } = await http.post("/api/auth/logout");
    redirectUrl = data.redirect_url;
  }
  catch {
    // The token may have expired already
  }
  signedOut = true;
  clearQueues();
  endSession();
  // An OIDC server wants to end its own session too
  if (redirectUrl) window.location.assign(redirectUrl);
}

const subscribe = (notify) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};

export const useUserId = () => useSyncExternalStore(subscribe, getUserId);
