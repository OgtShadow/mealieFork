import { groups, households } from "../../api/admin.js";
import { useUser } from "../../api/user.js";
import { t } from "../../i18n/i18n.js";
import { householdFields, toPreferences } from "../../shared/preferenceFields.js";
import { CrudList } from "../../ui/CrudList.jsx";
import { AdminLayout } from "./AdminLayout.jsx";

export function HouseholdsPage() {
  return <AdminLayout title={t("household.households")} text={t("home.admin.households-text")}><Households /></AdminLayout>;
}

function Households() {
  const { groupId, householdId } = useUser();
  const { data = [] } = groups.useAll();
  return (
    <CrudList
      resource={households}
      blank={{ name: "", groupId }}
      fields={(_, { id }) => [
        { name: "name", label: t("general.name"), required: true },
        ...(id ? householdFields() : [{ name: "groupId", type: "select", label: t("group.group"), required: true, options: data.map(group => ({ value: group.id, label: group.name })) }]),
      ]}
      toForm={item => ({ ...item.preferences, ...item })}
      toItem={({ name, groupId: group, ...values }, { id, preferences }) => (id
        ? { id, name, groupId: group, preferences: toPreferences(Object.fromEntries(Object.keys(preferences).map(key => [key, key === "id" ? preferences.id : values[key]]))) }
        : { name, groupId: group })}
      meta={item => [item.group, t("home.admin.people", item.users?.length ?? 0)].join(", ")}
      canRemove={item => item.id !== householdId && !item.users?.length}
      texts={{ add: t("home.admin.add-household"), edit: t("home.admin.edit-household"), empty: t("home.data.empty"), delete: t("home.admin.delete-household-text") }}
    />
  );
}
