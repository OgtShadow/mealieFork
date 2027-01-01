import { useHousehold } from "../../api/household.js";
import { useSaveHousehold } from "../../api/settings.js";
import { t } from "../../i18n/i18n.js";
import { Allowed } from "../../shared/Allowed.jsx";
import { householdFields, toPreferences } from "../../shared/preferenceFields.js";
import { FieldsForm } from "../../ui/FieldsForm.jsx";
import { PageState } from "../../ui/PageState.jsx";
import { SettingsLayout } from "../../shared/SettingsLayout.jsx";

export function HouseholdPage() {
  const query = useHousehold();
  const save = useSaveHousehold();
  return (
    <Allowed to="canManageHousehold">
      <SettingsLayout title={t("home.settings.household")}>
        <PageState query={query}>
          {({ name, preferences }) => (
            <>
              <p>{t("home.settings.household-name", { name })}</p>
              <FieldsForm guard initial={preferences} fields={householdFields()} save={{ ...save, mutate: (values, options) => save.mutate(toPreferences(values), options) }} />
            </>
          )}
        </PageState>
      </SettingsLayout>
    </Allowed>
  );
}
