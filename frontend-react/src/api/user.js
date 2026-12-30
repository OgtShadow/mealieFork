import { useQuery } from "@tanstack/react-query";
import { api, unwrap } from "./client.js";
import { requests } from "./http.js";

export const useUserQuery = () => useQuery({ queryKey: ["user", "self"], queryFn: () => unwrap(api.users.getOne("self")) });

/** The signed-in user. Use it only below RequireSession, which waits until the user is loaded. */
export const useUser = () => useUserQuery().data;

/** Public settings of the server, such as the allowed ways to sign in. */
export const useAppInfo = () =>
  useQuery({ queryKey: ["app", "about"], queryFn: () => unwrap(requests.get("/api/app/about")), staleTime: Infinity });
