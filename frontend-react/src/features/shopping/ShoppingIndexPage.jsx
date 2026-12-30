import { Navigate } from "react-router";
import { listPath } from "../../api/paths.js";
import { useCurrentList, useShoppingLists } from "../../api/shopping.js";
import { t } from "../../i18n/i18n.js";
import { Message, PageState } from "../../ui/PageState.jsx";
import { PageTitle } from "../../ui/PageTitle.jsx";
import { ListNameForm } from "./ListMenu.jsx";

/** Opens the list used last. Without any list it offers to create one. */
export function ShoppingIndexPage() {
  return <PageState query={useShoppingLists()}>{lists => <OpenList lists={lists} />}</PageState>;
}

function OpenList({ lists }) {
  const current = useCurrentList(lists);
  if (current) return <Navigate to={listPath(current.id)} replace />;
  return (
    <>
      <PageTitle>{t("home.nav.shopping")}</PageTitle>
      <Message title={t("home.shopping.no-lists")} action={<ListNameForm />} />
    </>
  );
}
