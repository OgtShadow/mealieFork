import { createBrowserRouter, Navigate, useLocation } from "react-router";
import { AppShell } from "./AppShell.jsx";
import { HomeRedirect } from "./HomeRedirect.jsx";
import { LoginPage } from "./LoginPage.jsx";
import { NotFoundPage } from "./NotFoundPage.jsx";
import {
  loadAdmin, loadCategoryContents, loadCookbooks, loadCreateRecipe, loadFinder, loadOrganizers, loadPlan, loadRecipe, loadRecipes, loadSettings, loadSharedRecipe,
  loadShopping, loadShoppingCategories, loadShoppingIndex, loadShoppingProducts, loadTimeline, loadToday,
} from "./pages.js";
import { ForgotPasswordPage, ResetPasswordPage } from "./PasswordPages.jsx";
import { RequireSession } from "./RequireSession.jsx";
import { RouteError } from "./RouteError.jsx";

const PLAN = "/household/mealplan/planner/view";

/** The old frontend had more addresses for the plan. People may have saved them. */
function PlanRedirect() {
  return <Navigate to={{ pathname: PLAN, search: useLocation().search }} replace />;
}

/** One page of a module with many pages */
const page = (path, load, name) => ({ path, lazy: async () => ({ Component: (await load())[name] }) });

const settings = [
  ["/user/profile", "SettingsPage"], ["/user/profile/edit", "ProfilePage"], ["/user/appearance", "AppearancePage"], ["/user/profile/api-tokens", "TokensPage"], ["/user/:id/favorites", "FavoritesRedirect"],
  ["/household", "HouseholdPage"], ["/household/members", "MembersPage"], ["/household/mealplan/settings", "PlanRulesPage"],
  ["/household/webhooks", "WebhooksPage"], ["/household/notifiers", "NotifiersPage"],
  ["/group", "GroupPage"], ["/group/migrations", "MigrationsPage"], ["/group/reports/:id", "ReportPage"],
  ["/group/data/recipes", "ManyRecipesPage"], ["/group/data/:kind?", "DataPage"],
].map(([path, name]) => page(path, loadSettings, name));

const admin = [
  ["/admin", "AdminPage"], ["/admin/site-settings", "ServerPage"], ["/admin/backups", "BackupsPage"], ["/admin/maintenance", "MaintenancePage"], ["/admin/setup", "SetupPage"],
  // The old frontend had a page for each item. Here a dialog on the list does the same.
  ["/admin/manage/users/*", "UsersPage"], ["/admin/manage/households/*", "HouseholdsPage"], ["/admin/manage/groups/*", "GroupsPage"],
].map(([path, name]) => page(path, loadAdmin, name));

const pages = [
  ...settings,
  ...admin,
  page("/g/:groupSlug/cookbooks", loadCookbooks, "CookbooksPage"),
  page("/g/:groupSlug/cookbooks/:slug", loadCookbooks, "CookbookPage"),
  page("/g/:groupSlug/recipes/finder", loadFinder, "FinderPage"),
  page("/g/:groupSlug/recipes/timeline", loadTimeline, "TimelinePage"),
  page("/g/:groupSlug/recipes/:kind", loadOrganizers, "OrganizersPage"),
  page("/g/:groupSlug", loadRecipes, "RecipesPage"),
  page("/g/:groupSlug/r/create/:way?", loadCreateRecipe, "CreatePage"),
  page("/g/:groupSlug/r/:slug", loadRecipe, "RecipePage"),
  page("/g/:groupSlug/shared/r/:shareId", loadSharedRecipe, "SharedRecipePage"),
  page("/shopping-lists", loadShoppingIndex, "ShoppingIndexPage"),
  page("/shopping-lists/:listId", loadShopping, "ShoppingPage"),
  page("/user/shopping-categories", loadShoppingCategories, "CategoriesPage"),
  page("/user/shopping-categories/:categoryId", loadCategoryContents, "ContentsPage"),
  page("/user/shopping-products", loadShoppingProducts, "ProductsPage"),
  { path: "/household/mealplan/planner", Component: PlanRedirect },
  { path: "/household/mealplan/planner/edit", Component: PlanRedirect },
  page(PLAN, loadPlan, "PlanPage"),
  page("/today", loadToday, "TodayPage"),
  { path: "*", Component: NotFoundPage },
];

export const routes = [
  { path: "/login", Component: LoginPage, ErrorBoundary: RouteError },
  { path: "/forgot-password", Component: ForgotPasswordPage, ErrorBoundary: RouteError },
  { path: "/reset-password", Component: ResetPasswordPage, ErrorBoundary: RouteError },
  {
    Component: RequireSession,
    ErrorBoundary: RouteError,
    HydrateFallback: () => null,
    children: [
      { path: "/", Component: HomeRedirect },
      // The inner ErrorBoundary keeps the navigation on the screen
      { Component: AppShell, children: [{ ErrorBoundary: RouteError, children: pages }] },
    ],
  },
];

export const createRouter = () => createBrowserRouter(routes, { basename: import.meta.env.BASE_URL });
