import { useAppInfo, useUser } from "../../api/user.js";
import { useChangePassword, useSaveProfile } from "../../api/settings.js";
import { t } from "../../i18n/i18n.js";
import { FieldsForm } from "../../ui/FieldsForm.jsx";
import { longEnough, samePassword } from "../../ui/passwordChecks.js";
import { Section, SettingsLayout } from "../../shared/SettingsLayout.jsx";

export function ProfilePage() {
  const user = useUser();
  const { data: info } = useAppInfo();
  const save = useSaveProfile();
  const changePassword = useChangePassword();
  return (
    <SettingsLayout title={t("home.settings.profile")}>
      <FieldsForm
        guard
        initial={user}
        save={save}
        error={t("home.settings.profile-failed")}
        fields={[
          { name: "fullName", label: t("user.full-name"), required: true, autoComplete: "name" },
          { name: "username", label: t("user.username"), required: true, autoComplete: "username" },
          // People who sign in through another service may have no email
          { name: "email", type: "email", label: t("user.email"), required: !!user.email, autoComplete: "email" },
          { name: "advanced", type: "switch", label: t("home.settings.advanced"), hint: t("home.settings.advanced-text") },
        ]}
      />
      {user.authMethod === "Mealie" && info?.allowPasswordLogin ? (
        <Section title={t("home.settings.change-password")} text={t("home.settings.password-text")}>
          <FieldsForm
            guard
            initial={{ current: "", next: "", again: "" }}
            save={changePassword}
            submit={t("home.settings.change-password")}
            submitVariant="outline"
            error={t("home.settings.password-failed")}
            // The new password ends this session on the server
            onSaved={() => window.location.reload()}
            fields={[
              { name: "current", type: "password", label: t("user.current-password"), required: true, autoComplete: "current-password" },
              { name: "next", type: "password", label: t("user.new-password"), required: true, autoComplete: "new-password", check: longEnough },
              { name: "again", type: "password", label: t("user.confirm-password"), required: true, autoComplete: "new-password", check: samePassword("next") },
            ]}
          />
        </Section>
      ) : null}
    </SettingsLayout>
  );
}
