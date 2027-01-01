import { Button } from "@mantine/core";
import { t } from "../i18n/i18n.js";
import { Message } from "../ui/PageState.jsx";
import classes from "./RouteError.module.css";

/**
 * Replaces a page that crashed or whose code did not load. The second case is common after an update
 * of the server, when an open tab asks for files that are gone, and a reload fixes it.
 */
export function RouteError() {
  return (
    <div className={classes.page}>
      <Message
        title={t("home.crash-title")}
        text={t("home.crash-text")}
        action={<Button onClick={() => window.location.reload()}>{t("home.reload")}</Button>}
      />
    </div>
  );
}
