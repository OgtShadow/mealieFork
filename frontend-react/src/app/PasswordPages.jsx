import { Anchor, Text } from "@mantine/core";
import { useMutation } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import { api, unwrap } from "../api/client.js";
import { t } from "../i18n/i18n.js";
import { FieldsForm } from "../ui/FieldsForm.jsx";
import { PageTitle } from "../ui/PageTitle.jsx";
import { longEnough, samePassword } from "../ui/passwordChecks.js";
import classes from "./LoginPage.module.css";

const ToLogin = () => <Anchor className={classes.link} component={Link} to="/login">{t("home.password.to-login")}</Anchor>;

export function ForgotPasswordPage() {
  const send = useMutation({ mutationFn: ({ email }) => unwrap(api.email.sendForgotPassword({ email })) });
  return (
    <main className={classes.page}>
      <PageTitle>{t("user.forgot-password")}</PageTitle>
      <Text>{t("home.password.forgot-text")}</Text>
      <FieldsForm
        initial={{ email: "" }}
        fields={[{ name: "email", type: "email", label: t("user.email"), required: true, autoComplete: "email" }]}
        save={send}
        submit={t("home.password.send")}
        // The server never says if there is such an account
        done={t("home.password.sent")}
        error={t("home.password.send-failed")}
      />
      <ToLogin />
    </main>
  );
}

export function ResetPasswordPage() {
  const token = useSearchParams()[0].get("token");
  const reset = useMutation({ mutationFn: ({ email, password, again }) => unwrap(api.users.resetPassword({ token, email, password, passwordConfirm: again })) });
  return (
    <main className={classes.page}>
      <PageTitle>{t("user.reset-password")}</PageTitle>
      {reset.isSuccess ? <Text role="status">{t("home.password.changed")}</Text> : token ? (
        <FieldsForm
          initial={{ email: "", password: "", again: "" }}
          fields={[
            { name: "email", type: "email", label: t("user.email"), required: true, autoComplete: "username" },
            { name: "password", type: "password", label: t("user.new-password"), required: true, autoComplete: "new-password", check: longEnough },
            { name: "again", type: "password", label: t("user.confirm-password"), required: true, autoComplete: "new-password", check: samePassword("password") },
          ]}
          save={reset}
          submit={t("user.reset-password")}
          error={t("home.password.reset-failed")}
        />
      ) : <Text>{t("home.password.no-token")}</Text>}
      <ToLogin />
    </main>
  );
}
