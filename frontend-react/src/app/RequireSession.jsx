import { Navigate, Outlet, useLocation } from "react-router";
import { useUserQuery } from "../api/user.js";
import { PageState } from "../ui/PageState.jsx";
import { useUserId } from "./session.js";

/** Shows the pages below it only to a signed-in user, and sends everyone else to the login page. */
export function RequireSession() {
  const userId = useUserId();
  const { pathname, search } = useLocation();

  if (!userId) {
    const target = pathname + search;
    return <Navigate to={target === "/" ? "/login" : `/login?redirect=${encodeURIComponent(target)}`} replace />;
  }
  // The key drops the state of all pages when another user signs in
  return <LoadedUser key={userId} />;
}

function LoadedUser() {
  return <PageState query={useUserQuery()}>{() => <Outlet />}</PageState>;
}
