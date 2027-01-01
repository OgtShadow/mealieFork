import { useQuery } from "@tanstack/react-query";
import { matchPath, Navigate, Outlet, useLocation } from "react-router";
import { unwrap } from "../api/client.js";
import { publicApi } from "../api/source.js";
import { PageState } from "../ui/PageState.jsx";

const SHARED = "/g/:groupSlug/shared/r/:shareId";
const PUBLIC = ["/g/:groupSlug", "/g/:groupSlug/r/:slug", "/g/:groupSlug/cookbooks", "/g/:groupSlug/cookbooks/:slug", "/g/:groupSlug/recipes/:kind"];

/** Without an account people see shared recipes and the recipes of a public group. The rest needs a login. */
export function GuestAccess() {
  const { pathname, search } = useLocation();
  if (matchPath(SHARED, pathname)) return <Outlet />;
  const match = PUBLIC.map(path => matchPath(path, pathname)).find(Boolean);
  const target = pathname + search;
  const login = <Navigate to={target === "/" ? "/login" : `/login?redirect=${encodeURIComponent(target)}`} replace />;
  return match ? <PublicGroup groupSlug={match.params.groupSlug} login={login} /> : login;
}

function PublicGroup({ groupSlug, login }) {
  const query = useQuery({
    queryKey: ["public-group", groupSlug],
    queryFn: async () => {
      const { error } = await publicApi(groupSlug).recipes.search({ page: 1, perPage: 1 });
      if (error && error.response?.status !== 404) return unwrap({ error });
      return !error;
    },
    staleTime: Infinity,
  });
  return <PageState query={query}>{isPublic => (isPublic ? <Outlet /> : login)}</PageState>;
}
