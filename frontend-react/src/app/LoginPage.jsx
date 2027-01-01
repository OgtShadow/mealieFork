import { Anchor, Button, Checkbox, Divider, Loader, PasswordInput, Stack, Text, TextInput } from "@mantine/core";
import { mdiGoogle, mdiLogin } from "@mdi/js";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router";
import { useAppInfo } from "../api/user.js";
import { t } from "../i18n/i18n.js";
import { isSafeRedirectTarget } from "../lib/redirect.js";
import { ErrorText } from "../ui/ErrorText.jsx";
import { Icon } from "../ui/Icon.jsx";
import { PageState } from "../ui/PageState.jsx";
import { PageTitle } from "../ui/PageTitle.jsx";
import classes from "./LoginPage.module.css";
import { finishServiceLogin, hasSignedOut, serviceLoginRedirect, signIn, startServiceLogin, useUserId } from "./session.js";

const ERRORS = { 401: "home.login.wrong", 423: "user.account-locked-please-try-again-later" };

export function LoginPage() {
  const info = useAppInfo();
  const [params] = useSearchParams();
  // The other service sends people back here with one of these
  const returning = params.has("code") || params.has("error");
  const redirect = returning ? serviceLoginRedirect() : params.get("redirect");

  if (useUserId()) return <Navigate to={isSafeRedirectTarget(redirect) ? redirect : "/"} replace />;

  return (
    <main className={classes.page}>
      <PageTitle>{t("home.login.title")}</PageTitle>
      {returning ? <ServiceReturn /> : <PageState query={info}>{data => <Ways info={data} redirect={redirect} />}</PageState>}
    </main>
  );
}

function Ways({ info: { allowPasswordLogin, enableOidc, oidcProviderName, oidcRedirect }, redirect }) {
  const [remember, setRemember] = useState(true);
  const [params] = useSearchParams();
  const { state } = useLocation();
  // The server can skip this page. ?direct=1 always shows it, for example when the other service does not work.
  const skip = enableOidc && oidcRedirect && params.get("direct") !== "1" && !hasSignedOut();

  useEffect(() => {
    if (skip) startServiceLogin({ remember: true, redirect });
  }, [skip, redirect]);

  if (skip) return <Waiting />;
  const rememberField = (
    <Checkbox label={t("user.remember-me")} description={t("home.login.remember-hint")} checked={remember} onChange={event => setRemember(event.currentTarget.checked)} />
  );
  return (
    <Stack gap="md">
      {state?.serviceError ? <ErrorText>{t(state.serviceError)}</ErrorText> : null}
      {allowPasswordLogin ? <PasswordForm remember={remember}>{rememberField}</PasswordForm> : null}
      {allowPasswordLogin && enableOidc ? <Divider label={t("home.login.or")} /> : null}
      {enableOidc && !allowPasswordLogin ? rememberField : null}
      {enableOidc ? (
        <Button
          variant={allowPasswordLogin ? "outline" : "filled"}
          leftSection={<Icon path={oidcProviderName.toLowerCase() === "google" ? mdiGoogle : mdiLogin} />}
          onClick={() => startServiceLogin({ remember, redirect })}
        >
          {t("home.login.with", { provider: oidcProviderName })}
        </Button>
      ) : null}
      {allowPasswordLogin || enableOidc ? null : <Text>{t("home.login.no-method")}</Text>}
    </Stack>
  );
}

const Waiting = () => <Stack align="center" role="status"><Loader /><Text>{t("home.login.waiting")}</Text></Stack>;

/** Finishes the login after the way back from the other service. */
function ServiceReturn() {
  const { search } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const fail = serviceError => navigate("/login?direct=1", { replace: true, state: { serviceError } });
    const refusal = new URLSearchParams(search).get("error");
    if (refusal) fail(refusal === "access_denied" ? "home.login.service-cancelled" : "home.login.service-failed");
    else finishServiceLogin(search).catch(error => fail(error.response?.status === 401 ? "home.login.service-refused" : "home.login.service-failed"));
  }, [search, navigate]);
  return <Waiting />;
}

function PasswordForm({ remember, children }) {
  const login = useMutation({ mutationFn: signIn });

  const submit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    login.mutate({ username: form.get("username").trim(), password: form.get("password"), remember });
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
        {children}
        {login.isError ? <ErrorText>{t(ERRORS[login.error.response?.status] ?? "home.error-text")}</ErrorText> : null}
        <Button type="submit" loading={login.isPending}>{t("home.login.submit")}</Button>
        <Anchor className={classes.link} component={Link} to="/forgot-password">{t("user.forgot-password")}</Anchor>
      </Stack>
    </form>
  );
}
