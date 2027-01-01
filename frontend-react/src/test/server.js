import { AxiosError } from "axios";
import { http } from "../api/http.js";

const encode = value => btoa(JSON.stringify(value)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");

export const makeToken = (sub, { expiresIn = 3600, id = 0, age = 0 } = {}) =>
  `header.${encode({ sub, id, iat: Math.floor(Date.now() / 1000) - age, exp: Math.floor(Date.now() / 1000) + expiresIn })}.signature`;

export const setCookie = (token) => { document.cookie = `mealie.access_token=${token}; Path=/`; };

/**
 * Answers the requests of the app with `handler({ method, url, token, data })`, which returns
 * [status, data]. The status 0 means that there is no connection. Returns the list of requests.
 */
export function fakeServer(handler) {
  const calls = [];
  http.defaults.adapter = async (config) => {
    const token = config.headers.get("Authorization")?.replace("Bearer ", "") ?? null;
    const request = { method: config.method, url: config.url, token, data: config.data };
    calls.push(`${request.method} ${request.url}`);
    const [status, data] = await handler(request);
    if (status === 0) throw new AxiosError("Network Error", "ERR_NETWORK", config);
    const response = { status, data, headers: {}, config };
    if (status >= 400) throw new AxiosError(`Status ${status}`, "ERR_BAD_RESPONSE", config, null, response);
    return response;
  };
  return calls;
}
