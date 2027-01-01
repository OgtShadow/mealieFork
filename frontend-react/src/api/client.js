import { requests } from "./http.js";
import { UserApi } from "./mealie/index.ts";

export const api = new UserApi(requests);

/** Turns the { data, error } result into a value or an exception, as TanStack Query expects. */
export async function unwrap(request) {
  const { data, error } = await request;
  if (error) throw error;
  return data;
}

/** The same, but gives null when the server does not have it. */
export async function findOne(request) {
  const { data, error } = await request;
  if (error && error.response?.status !== 404) throw error;
  return data;
}
