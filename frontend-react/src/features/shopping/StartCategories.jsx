import { useStartCategories } from "../../api/shoppingCategories.js";
import { t } from "../../i18n/i18n.js";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";

/** Turns on the user's own categories, with the departments of a shop to begin with. */
export function StartCategories({ opened, onClose }) {
  const start = useStartCategories();
  return (
    <ConfirmDialog
      opened={opened}
      title={t("home.shopping.own-categories")}
      text={t("home.shopping.own-categories-text")}
      action={t("home.shopping.turn-on")}
      color="brand"
      loading={start.isPending}
      error={start.isError ? t("home.shopping.needs-connection") : null}
      onConfirm={() => start.mutate(undefined, { onSuccess: onClose })}
      onClose={onClose}
    />
  );
}
