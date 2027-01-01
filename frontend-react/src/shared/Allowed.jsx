import { useUser } from "../api/user.js";
import { t } from "../i18n/i18n.js";
import { Message } from "../ui/PageState.jsx";

/** Shows a page only to people with a right, such as "canManage" or "admin". The server checks it again. */
export function Allowed({ to, children }) {
  return useUser()?.[to] ? children : <Message title={t("home.no-access-title")} text={t("home.no-access-text")} />;
}
