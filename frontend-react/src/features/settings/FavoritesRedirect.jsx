import { Navigate, useParams } from "react-router";
import { recipesPath } from "../../api/paths.js";
import { useUser } from "../../api/user.js";

/** The old frontend had a page for favorites. Here they are a filter of the recipes. */
export function FavoritesRedirect() {
  const { id } = useParams();
  const user = useUser();
  const filters = id === user.id || !/^[\w-]+$/.test(id) ? { favorites: "1" } : { queryFilter: `favorited_by.id IN ["${id}"]` };
  return <Navigate to={recipesPath(user.groupSlug, filters)} replace />;
}
