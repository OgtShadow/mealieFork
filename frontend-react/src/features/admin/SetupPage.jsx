import { Anchor, Stack, Text } from "@mantine/core";
import { Link } from "react-router";
import { useSetup } from "../../api/admin.js";
import { FIRST_EMAIL, useUser } from "../../api/user.js";
import { locale, t } from "../../i18n/i18n.js";
import { Allowed } from "../../shared/Allowed.jsx";
import classes from "../../shared/Settings.module.css";
import { householdFields } from "../../shared/preferenceFields.js";
import { FieldsForm } from "../../ui/FieldsForm.jsx";
import { PageTitle } from "../../ui/PageTitle.jsx";
import { longEnough, samePassword } from "../../ui/passwordChecks.js";

/** The first visit to a new Mealie. */
export function SetupPage() {
  return <Allowed to="admin"><Setup /></Allowed>;
}

function Setup() {
  const user = useUser();
  const setup = useSetup(user);
  const skip = <Anchor className={classes.link} component={Link} to={`/g/${user.groupSlug}`}>{t("home.setup.skip")}</Anchor>;
  // The form starts empty, so the first account does not keep its public name
  return (
    <Stack gap="lg" maw="var(--width-text)">
      <PageTitle>{t("home.setup.title")}</PageTitle>
      <Text>{t(user.email === FIRST_EMAIL ? "home.setup.text" : "home.setup.done")}</Text>
      {user.email === FIRST_EMAIL || setup.isError ? (
        <FieldsForm
          guard
          initial={{ fullName: "", username: "", email: "", password: "", again: "", firstDayOfWeek: 1, publicRecipes: false, seed: true, locale }}
          save={setup}
          submit={t("home.setup.save")}
          error={t("home.setup.failed")}
          // The new password ends this session on the server
          onSaved={() => window.location.assign(import.meta.env.BASE_URL)}
          fields={[
            { name: "fullName", label: t("user.full-name"), required: true, autoComplete: "name" },
            { name: "username", label: t("user.username"), required: true, autoComplete: "username" },
            { name: "email", type: "email", label: t("user.email"), hint: t("home.setup.email-hint"), required: true, autoComplete: "email" },
            { name: "password", type: "password", label: t("user.new-password"), required: true, autoComplete: "new-password", check: longEnough },
            { name: "again", type: "password", label: t("user.confirm-password"), required: true, autoComplete: "new-password", check: samePassword("password") },
            householdFields()[0],
            { name: "publicRecipes", type: "switch", label: t("home.setup.public"), hint: t("home.setup.public-hint") },
            { name: "seed", type: "switch", label: t("home.setup.seed"), hint: t("home.setup.seed-hint") },
          ]}
        />
      ) : null}
      {skip}
    </Stack>
  );
}
