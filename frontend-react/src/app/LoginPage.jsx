import { Anchor, Button, Checkbox, PasswordInput, Stack, Text, TextInput } from "@mantine/core";
import { useMutation } from "@tanstack/react-query";
import { Link, Navigate, useSearchParams } from "react-router";
import { useAppInfo } from "../api/user.js";
import { t } from "../i18n/i18n.js";
import { isSafeRedirectTarget } from "../lib/redirect.js";
import { ErrorText } from "../ui/ErrorText.jsx";
import { PageState } from "../ui/PageState.jsx";
import { PageTitle } from "../ui/PageTitle.jsx";
import classes from "./LoginPage.module.css";
import { signIn, useUserId } from "./session.js";

const ERRORS = { 401: "home.login.wrong", 423: "user.account-locked-please-try-again-later" };

export function LoginPage() {
  const info = useAppInfo();
  const [params] = useSearchParams();
  const redirect = params.get("redirect");

  if (useUserId()) return <Navigate to={isSafeRedirectTarget(redirect) ? redirect : "/"} replace />;

  return (
    <main className={classes.page}>
      <PageTitle>{t("home.login.title")}</PageTitle>
      <PageState query={info}>
        {({ allowPasswordLogin, enableOidc, oidcProviderName }) => (
          <>
            {allowPasswordLogin ? <PasswordForm /> : null}
            {/* The way back from the OIDC server comes with the shared home login */}
            {enableOidc ? <Text>{t("home.login.oidc", { provider: oidcProviderName })}</Text> : null}
            {allowPasswordLogin || enableOidc ? null : <Text>{t("home.login.no-method")}</Text>}
          </>
        )}
      </PageState>
    </main>
  );
}

function PasswordForm() {
  const login = useMutation({ mutationFn: signIn });

  const submit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    login.mutate({ username: form.get("username").trim(), password: form.get("password"), remember: form.has("remember") });
  };

  return (
    <form onSubmit={submit}>
      <Stack gap="md">
        <TextInput name="username" label={t("user.email-or-username")} autoComplete="username" autoCapitalize="none" required withAsterisk={false} />
        <PasswordInput
          name="password"
          label={t("user.password")}
          autoComplete="current-password"
          visibilityToggleButtonProps={{ "aria-label": t("home.login.show-password") }}
          required
          withAsterisk={false}
        />
        <Checkbox name="remember" label={t("user.remember-me")} description={t("home.login.remember-hint")} defaultChecked />
        {login.isError ? <ErrorText>{t(ERRORS[login.error.response?.status] ?? "home.error-text")}</ErrorText> : null}
        <Button type="submit" loading={login.isPending}>{t("home.login.submit")}</Button>
        <Anchor className={classes.link} component={Link} to="/forgot-password">{t("user.forgot-password")}</Anchor>
      </Stack>
    </form>
  );
}
