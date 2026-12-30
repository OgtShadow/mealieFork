import { useQuery } from "@tanstack/react-query";
import { api, unwrap } from "./client.js";

/** The people of the household, by name. */
export const useMembers = () =>
  useQuery({
    queryKey: ["household", "members"],
    queryFn: () => unwrap(api.households.fetchMembers()),
    select: data => data.items.toSorted((a, b) => (a.fullName ?? "").localeCompare(b.fullName ?? "")),
  });
