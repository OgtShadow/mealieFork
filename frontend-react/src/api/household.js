import { useQuery } from "@tanstack/react-query";
import { api, unwrap } from "./client.js";
import { useUser } from "./user.js";

/** The household of the user with its `preferences`. They change once in a while, so one request is enough. */
export const useHousehold = () =>
  useQuery({
    queryKey: ["household", "self"],
    queryFn: () => unwrap(api.households.getCurrentUserHousehold()),
    staleTime: Infinity,
  });

/** The people of the household, by name. */
export function useMembers() {
  const householdId = useUser()?.householdId;
  return useQuery({
    queryKey: ["household", "members"],
    queryFn: () => unwrap(api.groups.fetchMembers()),
    // Only managers may ask for the household itself
    select: data => data.items.filter(member => member.householdId === householdId).toSorted((a, b) => (a.fullName ?? "").localeCompare(b.fullName ?? "")),
  });
}
