import { Text } from "@mantine/core";
import { useGroup } from "../../api/recipeImport.js";
import { useSaveGroup } from "../../api/settings.js";
import { t } from "../../i18n/i18n.js";
import { Allowed } from "../../shared/Allowed.jsx";
import { groupFields } from "../../shared/preferenceFields.js";
import { FieldsForm } from "../../ui/FieldsForm.jsx";
import { PageState } from "../../ui/PageState.jsx";
import { AiPrompts } from "./AiPrompts.jsx";
import { AiSettings } from "./AiSettings.jsx";
import { SettingsLayout } from "../../shared/SettingsLayout.jsx";

export function GroupPage() {
  const save = useSaveGroup();
  return (
    <Allowed to="canManage">
      <SettingsLayout title={t("home.settings.group")}>
        <PageState query={useGroup()}>
          {group => (
            <>
              <Text>{t("home.settings.group-name", { name: group.name })}</Text>
              <FieldsForm guard initial={group.preferences} fields={groupFields()} save={save} />
              <AiSettings settings={group.aiProviderSettings} />
              <AiPrompts aiEnabled={group.aiProviderSettings.aiEnabled} />
            </>
          )}
        </PageState>
      </SettingsLayout>
    </Allowed>
  );
}
