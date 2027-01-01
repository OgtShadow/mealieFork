import {
  mdiAccountGroupOutline, mdiAccountMultipleOutline, mdiAccountOutline, mdiBackupRestore, mdiBellOutline, mdiBookOpenPageVariantOutline, mdiCalendarCheckOutline, mdiCartOutline,
  mdiCheckboxMultipleMarkedOutline, mdiDatabaseImportOutline, mdiHarddisk, mdiHeartOutline, mdiHomeGroup, mdiHomeOutline, mdiKeyOutline, mdiPaletteOutline,
  mdiServer, mdiShapeOutline, mdiShieldAccountOutline, mdiTagMultipleOutline, mdiTuneVariant, mdiWebhook,
} from "@mdi/js";

export const ADMIN_PAGES = [
  { to: "/admin/manage/users", under: "/admin/manage/users/", name: "user.users", hint: "users-hint", icon: mdiAccountMultipleOutline },
  { to: "/admin/manage/households", under: "/admin/manage/households/", name: "household.households", hint: "households-hint", icon: mdiHomeGroup },
  { to: "/admin/manage/groups", under: "/admin/manage/groups/", name: "group.groups", hint: "groups-hint", icon: mdiAccountGroupOutline },
  { to: "/admin/backups", name: "home.admin.backups", hint: "backups-hint", icon: mdiBackupRestore },
  { to: "/admin/maintenance", name: "home.admin.storage", hint: "storage-hint", icon: mdiHarddisk },
  { to: "/admin/site-settings", name: "home.admin.server", hint: "server-hint", icon: mdiServer },
];

/**
 * All settings that a person can open, in groups: { title, pages }. `right` is what people need to see a page,
 * `advanced` is for those who turned on the advanced options. `outside` pages are not a part of the settings.
 * `under` is the start of other addresses of the same page.
 */
export function settingsPages(user) {
  const groups = [
    { title: "home.settings.account", pages: [
      { to: "/user/profile/edit", name: "home.settings.profile", hint: "profile-hint", icon: mdiAccountOutline },
      { to: "/user/appearance", name: "home.settings.appearance", hint: "appearance-hint", icon: mdiPaletteOutline },
      { to: "/user/shopping-categories", under: "/user/shopping-categories/", name: "home.shopping.my-categories", hint: "shopping-categories-hint", icon: mdiShapeOutline },
      { to: "/user/shopping-products", name: "home.shopping.product-categories", hint: "shopping-products-hint", icon: mdiCartOutline },
      { to: `/user/${user.id}/favorites`, name: "home.settings.favorites", hint: "favorites-hint", icon: mdiHeartOutline, outside: true },
      { to: "/user/profile/api-tokens", name: "settings.token.api-tokens", hint: "tokens-hint", icon: mdiKeyOutline, advanced: true },
    ] },
    { title: "household.household", pages: [
      { to: "/household", name: "home.settings.household", hint: "household-hint", icon: mdiHomeOutline, right: "canManageHousehold" },
      { to: "/household/members", name: "home.settings.members", hint: "members-hint", icon: mdiShieldAccountOutline, right: "canManage" },
      { to: "/household/mealplan/settings", name: "home.settings.plan-rules", hint: "plan-rules-hint", icon: mdiCalendarCheckOutline },
      { to: "/household/webhooks", name: "settings.webhooks.webhooks", hint: "webhooks-hint", icon: mdiWebhook, right: "canManageHousehold", advanced: true },
      { to: "/household/notifiers", name: "home.settings.notifiers", hint: "notifiers-hint", icon: mdiBellOutline, right: "canManageHousehold", advanced: true },
    ] },
    { title: "home.settings.recipes", pages: [
      { to: `/g/${user.groupSlug}/cookbooks`, name: "cookbook.cookbooks", hint: "cookbooks-hint", icon: mdiBookOpenPageVariantOutline, outside: true },
      { to: "/group/data/foods", under: "/group/data", name: "home.settings.data", hint: "data-hint", icon: mdiTagMultipleOutline },
      { to: "/group/data/recipes", name: "home.settings.many-recipes", hint: "many-recipes-hint", icon: mdiCheckboxMultipleMarkedOutline },
      { to: "/group/migrations", under: "/group/reports/", name: "home.settings.migrations", hint: "migrations-hint", icon: mdiDatabaseImportOutline, advanced: true },
    ] },
    { title: "group.group", pages: [{ to: "/group", name: "home.settings.group", hint: "group-hint", icon: mdiTuneVariant, right: "canManage" }] },
    { title: "home.settings.server", pages: [{ to: "/admin", name: "home.settings.admin", hint: "admin-hint", icon: mdiServer, right: "admin" }] },
  ];
  return groups
    .map(({ title, pages }) => ({ title, pages: pages.filter(({ right, advanced }) => (!right || user[right]) && (!advanced || user.advanced)) }))
    .filter(({ pages }) => pages.length > 0);
}

/** The page of the list that an address belongs to */
export const findPage = (pages, pathname) =>
  pages.find(({ to }) => to === pathname) ?? pages.find(({ under }) => under && pathname.startsWith(under));
