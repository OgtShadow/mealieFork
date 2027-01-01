import { planRules } from "../../api/resource.js";
import { formatWeekdayIndex, t } from "../../i18n/i18n.js";
import { ENTRY_TYPES } from "../../lib/mealPlan.js";
import { RuleFields } from "../../shared/RuleFields.jsx";
import { CrudList } from "../../ui/CrudList.jsx";
import { SettingsLayout } from "../../shared/SettingsLayout.jsx";

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const dayName = day => (day === "unset" ? t("home.settings.every-day") : formatWeekdayIndex(DAYS.indexOf(day)));
const typeName = type => (type === "unset" ? t("home.settings.every-meal") : t(`meal-plan.${type}`));

const fields = (_, rule) => [
  { name: "day", type: "select", required: true, label: t("home.settings.day"), options: ["unset", ...DAYS.slice(1), "sunday"].map(value => ({ value, label: dayName(value) })) },
  { name: "entryType", type: "select", required: true, label: t("meal-plan.meal-type"), options: ["unset", ...ENTRY_TYPES].map(value => ({ value, label: typeName(value) })) },
  { name: "queryFilterString", render: ({ value, onChange }) => <RuleFields key="rules" filter={rule.queryFilter} text={value} onChange={onChange} /> },
];

export function PlanRulesPage() {
  return (
    <SettingsLayout title={t("home.settings.plan-rules")} text={t("home.settings.plan-rules-text")}>
      <CrudList
        resource={planRules}
        blank={{ day: "unset", entryType: "unset", queryFilterString: "" }}
        fields={fields}
        nameOf={({ day, entryType }) => `${dayName(day)}, ${typeName(entryType)}`}
        meta={({ queryFilter }) => t("home.rules.count", queryFilter?.parts?.length ?? 0)}
        texts={{ add: t("home.settings.add-plan-rule"), edit: t("home.settings.edit-plan-rule"), empty: t("home.settings.no-plan-rules"), delete: t("home.settings.delete-plan-rule-text") }}
      />
    </SettingsLayout>
  );
}
