import { Button, Modal, Stack, Text, TextInput } from "@mantine/core";
import { useRef } from "react";
import { groups, households, users, useResetToken, useUnlockUsers } from "../../api/admin.js";
import { useUser } from "../../api/user.js";
import { t } from "../../i18n/i18n.js";
import { CopyButton } from "../../ui/CopyButton.jsx";
import { CrudList } from "../../ui/CrudList.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { longEnough } from "../../ui/passwordChecks.js";
import { AdminLayout } from "./AdminLayout.jsx";

const RIGHTS = [["canOrganize", "home.settings.can-organize"], ["canManageHousehold", "home.settings.can-manage-household"], ["canManage", "home.settings.can-manage"]];
const METHODS = ["Mealie", "LDAP", "OIDC", "ReverseProxy"];

export function UsersPage() {
  return <AdminLayout title={t("user.users")}><Users /></AdminLayout>;
}

function Users() {
  const user = useUser();
  const { data: groupList = [] } = groups.useAll();
  const { data: householdList = [] } = households.useAll();
  const unlock = useUnlockUsers();
  const reset = useResetToken();
  const byName = items => items.map(({ name }) => ({ value: name, label: name }));

  // The server gives an administrator all the rights
  const fields = ({ group, admin }, { id }) => [
    { name: "fullName", label: t("user.full-name"), required: true },
    { name: "username", label: t("user.username"), required: true },
    { name: "email", type: "email", label: t("user.email"), required: true },
    id ? null : { name: "password", type: "password", label: t("user.password"), required: true, autoComplete: "new-password", check: longEnough },
    { name: "group", type: "select", label: t("group.group"), required: true, options: byName(groupList), also: () => ({ household: null }) },
    { name: "household", type: "select", label: t("household.household"), required: true, options: byName(householdList.filter(item => item.group === group)) },
    id ? { name: "authMethod", type: "select", label: t("home.admin.sign-in"), required: true, options: METHODS.map(value => ({ value, label: value === "Mealie" ? t("user.password") : value })) } : null,
    { name: "admin", type: "switch", label: t("home.admin.is-admin"), hint: t("home.admin.is-admin-hint"), disabled: id === user.id },
    ...(admin ? [] : RIGHTS.map(([name, label]) => ({ name, type: "switch", label: t(label) }))),
    { name: "advanced", type: "switch", label: t("home.settings.advanced") },
  ].filter(Boolean);

  return (
    <>
      <Text role="status">{unlock.isSuccess ? t("home.admin.unlocked", unlock.data.unlocked) : null}</Text>
      {unlock.isError || reset.isError ? <ErrorText>{t("home.shopping.needs-connection")}</ErrorText> : null}
      <CrudList
        resource={users}
        blank={{ fullName: "", username: "", email: "", password: "", group: user.group, household: user.household, canOrganize: true }}
        fields={fields}
        nameOf={item => item.fullName || item.username}
        meta={item => [item.username, item.household, item.admin && t("home.admin.is-admin")].filter(Boolean).join(", ")}
        canRemove={item => item.id !== user.id}
        menu={item => (item.authMethod === "Mealie" && item.email ? [[t("home.admin.reset-link"), () => reset.mutate(item.email)]] : [])}
        texts={{ add: t("home.admin.add-user"), edit: t("home.admin.edit-user"), empty: t("home.data.empty"), delete: t("home.admin.delete-user-text"), refused: t("home.admin.user-exists") }}
        extra={<Button variant="outline" loading={unlock.isPending} onClick={() => unlock.mutate()}>{t("home.admin.unlock")}</Button>}
      />
      <Modal opened={!!reset.data} onClose={reset.reset} title={t("home.admin.reset-link")} closeButtonProps={{ "aria-label": t("general.close") }}>
        {reset.data ? <ResetLink token={reset.data.token} /> : null}
      </Modal>
    </>
  );
}

function ResetLink({ token }) {
  const fieldRef = useRef(null);
  return (
    <Stack gap="md">
      <Text>{t("home.admin.reset-link-text")}</Text>
      <TextInput
        ref={fieldRef}
        label={t("home.admin.reset-link")}
        value={`${window.location.origin}${import.meta.env.BASE_URL}reset-password?token=${encodeURIComponent(token)}`}
        readOnly
        onFocus={event => event.currentTarget.select()}
      />
      <CopyButton fieldRef={fieldRef} />
    </Stack>
  );
}
