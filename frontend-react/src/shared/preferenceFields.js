import { formatWeekdayIndex, t } from "../i18n/i18n.js";

/** The settings of a household. The household, its administrator and the first setup use the same fields. */
export const householdFields = () => [
  { name: "firstDayOfWeek", type: "select", required: true, label: t("settings.first-day-of-week"), options: [1, 2, 3, 4, 5, 6, 0].map(day => ({ value: String(day), label: formatWeekdayIndex(day) })) },
  { name: "privateHousehold", type: "switch", label: t("household.private-household"), hint: t("household.private-household-description") },
  { name: "lockRecipeEditsFromOtherHouseholds", type: "switch", label: t("household.lock-recipe-edits-from-other-households"), hint: t("household.lock-recipe-edits-from-other-households-description") },
  { name: "recipePublic", type: "switch", label: t("home.settings.new-public"), hint: t("group.allow-users-outside-of-your-group-to-see-your-recipes-description") },
  { name: "recipeShowNutrition", type: "switch", label: t("home.settings.new-nutrition") },
  { name: "recipeShowAssets", type: "switch", label: t("home.settings.new-assets") },
  { name: "recipeDisableComments", type: "switch", label: t("home.settings.new-comments") },
];

export const toPreferences = ({ firstDayOfWeek, ...preferences }) => ({ ...preferences, firstDayOfWeek: Number(firstDayOfWeek) });

export const groupFields = () => [{ name: "privateGroup", type: "switch", label: t("group.private-group"), hint: t("group.private-group-description") }];
