import { FileInput } from "@mantine/core";
import { useSaveCooked } from "../../api/history.js";
import { useUser } from "../../api/user.js";
import { t } from "../../i18n/i18n.js";
import { nextDays } from "../../lib/days.js";
import { FieldsForm } from "../../ui/FieldsForm.jsx";

/** Writes down that somebody cooked the recipe. */
export function CookedForm({ recipe, onSaved }) {
  const { fullName, username } = useUser();
  const [today] = nextDays(1);
  return (
    <FieldsForm
      initial={{ subject: t("recipe.user-made-this", { user: fullName || username }), date: today, message: "", image: null }}
      save={useSaveCooked(recipe)}
      onSaved={onSaved}
      fields={[
        { name: "date", type: "date", label: t("home.history.when"), required: true, check: value => (value > today ? "home.history.future" : null) },
        { name: "message", type: "textarea", label: t("home.history.message"), hint: t("home.history.message-hint") },
        { name: "image", render: ({ value, onChange }) => <FileInput key="image" label={t("home.history.add-photo")} placeholder={t("home.import.choose-file")} accept="image/*" value={value} onChange={onChange} clearable /> },
      ]}
    />
  );
}
