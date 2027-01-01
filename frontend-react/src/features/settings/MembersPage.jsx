import { Text } from "@mantine/core";
import { useMemberRights, useSaveRights } from "../../api/settings.js";
import { useUser } from "../../api/user.js";
import { t } from "../../i18n/i18n.js";
import { Allowed } from "../../shared/Allowed.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { PageState } from "../../ui/PageState.jsx";
import { SwitchRow } from "../../ui/SwitchRow.jsx";
import { SettingsLayout } from "../../shared/SettingsLayout.jsx";
import classes from "../../shared/Settings.module.css";

const RIGHTS = [["canOrganize", "home.settings.can-organize"], ["canManageHousehold", "home.settings.can-manage-household"], ["canManage", "home.settings.can-manage"]];

export function MembersPage() {
  return (
    <Allowed to="canManage">
      <SettingsLayout title={t("home.settings.members")} text={t("home.settings.members-text")}><Members /></SettingsLayout>
    </Allowed>
  );
}

function Members() {
  const query = useMemberRights();
  const { id: ownId } = useUser();
  const save = useSaveRights();
  const change = ({ id, canInvite, canManage, canManageHousehold, canOrganize }, right, value) =>
    save.mutate({ userId: id, canInvite, canManage, canManageHousehold, canOrganize, [right]: value });
  return (
    <PageState query={query}>
      {members => (
        <>
          {save.isError ? <ErrorText>{t("home.recipe.save-failed")}</ErrorText> : null}
          <ul className={classes.rows}>
            {members.map(member => (
              <li key={member.id}>
                <Text fw="var(--weight-bold)">{member.fullName || member.username}</Text>
                {/* The server refuses a change of the own rights and of an administrator */}
                {member.admin ? <Text c="dimmed">{t("home.settings.admin-rights")}</Text> : RIGHTS.map(([right, label]) => (
                  <SwitchRow key={right} label={t(label)} checked={member[right]} disabled={member.id === ownId || save.isPending} onChange={value => change(member, right, value)} />
                ))}
              </li>
            ))}
          </ul>
        </>
      )}
    </PageState>
  );
}
