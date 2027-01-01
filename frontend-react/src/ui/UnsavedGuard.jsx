import { useBlocker } from "react-router";
import { t } from "../i18n/i18n.js";
import { ConfirmDialog } from "./ConfirmDialog.jsx";
import { hasUnsaved } from "./unsaved.js";

/** One for the whole app, because the router allows only one blocker. Forms report themselves with useUnsaved. */
export function UnsavedGuard() {
  const blocker = useBlocker(hasUnsaved);
  return (
    <ConfirmDialog
      opened={blocker.state === "blocked"}
      title={t("home.form.leave")}
      text={t("home.form.leave-text")}
      action={t("home.form.leave-action")}
      onConfirm={() => blocker.proceed()}
      onClose={() => blocker.reset()}
    />
  );
}
