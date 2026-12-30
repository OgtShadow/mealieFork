import { useQuery } from "@tanstack/react-query";
import { api, unwrap } from "./client.js";

/** The household of the user with its `preferences`. They change once in a while, so one request is enough. */
export const useHousehold = () =>
  useQuery({
    queryKey: ["household", "self"],
    queryFn: () => unwrap(api.households.getCurrentUserHousehold()),
    staleTime: Infinity,
  });

/** The people of the household, by name. */
export const useMembers = () =>
  useQuery({
    queryKey: ["household", "members"],
    queryFn: () => unwrap(api.households.fetchMembers()),
    select: data => data.items.toSorted((a, b) => (a.fullName ?? "").localeCompare(b.fullName ?? "")),
  });
