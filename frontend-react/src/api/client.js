import { requests } from "./http.js";
import { UserApi } from "./mealie/index.ts";

export const api = new UserApi(requests);

/** Turns the { data, error } result into a value or an exception, as TanStack Query expects. */
export async function unwrap(request) {
  const { data, error } = await request;
  if (error) throw error;
  return data;
}
