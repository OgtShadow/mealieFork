import { Button } from "@mantine/core";
import { Link } from "react-router";
import { t } from "../i18n/i18n.js";
import { Message } from "../ui/PageState.jsx";

export function NotFoundPage() {
  return <Message title={t("home.not-found")} action={<Button component={Link} to="/">{t("home.nav.recipes")}</Button>} />;
}
