import { Outlet } from "react-router";
import { useUserQuery } from "../api/user.js";
import { PageState } from "../ui/PageState.jsx";
import { GuestAccess } from "./GuestAccess.jsx";
import { useUserId } from "./session.js";

/** Shows the pages below it to a signed-in user. For everyone else see GuestAccess. */
export function RequireSession() {
  const userId = useUserId();
  if (!userId) return <GuestAccess />;
  // The key drops the state of all pages when another user signs in
  return <LoadedUser key={userId} />;
}

function LoadedUser() {
  return <PageState query={useUserQuery()}>{() => <Outlet />}</PageState>;
}
