import { useQuery } from "@tanstack/react-query";
import { api, unwrap } from "./client.js";
import { readToken } from "../lib/token.js";
import { requests } from "./http.js";

const hasToken = () => !!readToken();

export const useUserQuery = () =>
  useQuery({ queryKey: ["user", "self"], queryFn: () => unwrap(api.users.getOne("self")), enabled: hasToken });

/** The signed-in user. Undefined for guests, who see only recipes (see app/GuestAccess.jsx). */
export const useUser = () => useUserQuery().data;

/** Public settings of the server, such as the allowed ways to sign in. */
export const useAppInfo = () =>
  useQuery({ queryKey: ["app", "about"], queryFn: () => unwrap(requests.get("/api/app/about")), staleTime: Infinity });
