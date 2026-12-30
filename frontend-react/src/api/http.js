import axios from "axios";
import { locale } from "../i18n/i18n.js";
import { readToken } from "../lib/token.js";

/** All requests to the backend go through this instance. app/session.js adds the handling of 401. */
export const http = axios.create({ baseURL: import.meta.env.BASE_URL, withCredentials: true });

http.interceptors.request.use((config) => {
  const token = readToken();
  if (token) config.headers.set("Authorization", `Bearer ${token}`);
  config.headers.set("Accept-Language", locale);
  // The server cannot see that the page is in a frame, and then the session cookie needs other attributes
  if (window.self !== window.top) config.headers.set("X-Mealie-Embedded", "true");
  return config;
});

const settle = request => request.then(
  response => ({ response, data: response.data ?? null, error: null }),
  error => ({ response: null, data: null, error }),
);

/** The interface that Mealie's API client expects. Its methods never throw. `defaults` is an axios config. */
export const createRequests = defaults => ({
  get: (url, params = {}, config) => settle(http.get(url, { ...defaults, ...config, params })),
  post: (url, data, config) => settle(http.post(url, data, { ...defaults, ...config })),
  put: (url, data, config) => settle(http.put(url, data, { ...defaults, ...config })),
  patch: (url, data, config) => settle(http.patch(url, data, { ...defaults, ...config })),
  delete: (url, config) => settle(http.delete(url, { ...defaults, ...config })),
});

export const requests = createRequests();
