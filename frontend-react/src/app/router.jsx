import { createBrowserRouter, Navigate, useLocation } from "react-router";
import { AppShell } from "./AppShell.jsx";
import { HomeRedirect } from "./HomeRedirect.jsx";
import { LoginPage } from "./LoginPage.jsx";
import { NotFoundPage } from "./NotFoundPage.jsx";
import { loadCreateRecipe, loadPlan, loadRecipe, loadRecipes, loadSharedRecipe, loadShopping, loadShoppingIndex, loadToday } from "./pages.js";
import { RequireSession } from "./RequireSession.jsx";
import { RouteError } from "./RouteError.jsx";

const PLAN = "/household/mealplan/planner/view";

/** The old frontend had more addresses for the plan. People may have saved them. */
function PlanRedirect() {
  return <Navigate to={{ pathname: PLAN, search: useLocation().search }} replace />;
}

const pages = [
  { path: "/g/:groupSlug", lazy: async () => ({ Component: (await loadRecipes()).RecipesPage }) },
  { path: "/g/:groupSlug/r/create/:way?", lazy: async () => ({ Component: (await loadCreateRecipe()).CreatePage }) },
  { path: "/g/:groupSlug/r/:slug", lazy: async () => ({ Component: (await loadRecipe()).RecipePage }) },
  { path: "/g/:groupSlug/shared/r/:shareId", lazy: async () => ({ Component: (await loadSharedRecipe()).SharedRecipePage }) },
  { path: "/shopping-lists", lazy: async () => ({ Component: (await loadShoppingIndex()).ShoppingIndexPage }) },
  { path: "/shopping-lists/:listId", lazy: async () => ({ Component: (await loadShopping()).ShoppingPage }) },
  { path: "/household/mealplan/planner", Component: PlanRedirect },
  { path: "/household/mealplan/planner/edit", Component: PlanRedirect },
  { path: PLAN, lazy: async () => ({ Component: (await loadPlan()).PlanPage }) },
  { path: "/today", lazy: async () => ({ Component: (await loadToday()).TodayPage }) },
  { path: "*", Component: NotFoundPage },
];

export const routes = [
  { path: "/login", Component: LoginPage, ErrorBoundary: RouteError },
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
