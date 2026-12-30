import { useParams } from "react-router";
import { api } from "./client.js";
import { requests } from "./http.js";
import { PublicExploreApi } from "./mealie/client-public.ts";
import { useUser } from "./user.js";

const publicApis = new Map();

/** The recipes that a group shows to everyone. The server answers 404 for a private group. */
export function publicApi(groupSlug) {
  if (!publicApis.has(groupSlug)) publicApis.set(groupSlug, new PublicExploreApi(requests, groupSlug).explore);
  return publicApis.get(groupSlug);
}

/**
 * Where the recipes of the current page come from.
 * `own` is true for the group of the signed-in user: only there people can rate, plan and shop.
 * `key` belongs at the start of the query key, after "recipes".
 */
export function useSource() {
  const user = useUser();
  const { groupSlug = user?.groupSlug } = useParams();
  const own = !!user && user.groupSlug === groupSlug;
  return { groupSlug, own, key: own ? "own" : groupSlug, api: own ? api : publicApi(groupSlug) };
}
