import { Navigate } from "react-router";
import { FIRST_EMAIL, useUser } from "../api/user.js";

/** The first account of a new Mealie starts with the setup, because everybody knows its password. */
export function HomeRedirect() {
  const { admin, email, groupSlug } = useUser();
  return <Navigate to={admin && email === FIRST_EMAIL ? "/admin/setup" : `/g/${groupSlug}`} replace />;
}
