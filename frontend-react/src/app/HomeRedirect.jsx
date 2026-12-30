import { Navigate } from "react-router";
import { useUser } from "../api/user.js";

export function HomeRedirect() {
  return <Navigate to={`/g/${useUser().groupSlug}`} replace />;
}
