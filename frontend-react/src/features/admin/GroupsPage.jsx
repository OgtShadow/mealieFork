import { groups } from "../../api/admin.js";
import { useUser } from "../../api/user.js";
import { t } from "../../i18n/i18n.js";
import { groupFields } from "../../shared/preferenceFields.js";
import { CrudList } from "../../ui/CrudList.jsx";
import { AdminLayout } from "./AdminLayout.jsx";

export function GroupsPage() {
  return <AdminLayout title={t("group.groups")} text={t("home.admin.groups-text")}><Groups /></AdminLayout>;
}

function Groups() {
  const { groupId } = useUser();
  return (
    <CrudList
      resource={groups}
      blank={{ name: "" }}
      fields={(_, { id }) => [{ name: "name", label: t("general.name"), required: true }, ...(id ? groupFields() : [])]}
      toForm={item => ({ ...item, privateGroup: item.preferences?.privateGroup })}
      toItem={({ name, privateGroup }, { id, preferences }) => (id ? { id, name, preferences: { ...preferences, privateGroup } } : { name })}
      meta={item => t("home.admin.people", item.users?.length ?? 0)}
      canRemove={item => item.id !== groupId && !item.users?.length}
      texts={{ add: t("home.admin.add-group"), edit: t("home.admin.edit-group"), empty: t("home.data.empty"), delete: t("home.admin.delete-group-text") }}
    />
  );
}
