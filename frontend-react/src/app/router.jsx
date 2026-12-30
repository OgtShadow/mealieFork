import { createBrowserRouter, Navigate } from "react-router";
import { GROUP_SLUG } from "../api/client.js";
import { AppShell } from "./AppShell.jsx";
import { NotFoundPage } from "./NotFoundPage.jsx";
import { loadPlan, loadRecipe, loadRecipes, loadShopping, loadToday } from "./pages.js";

export const router = createBrowserRouter([
  {
    Component: AppShell,
    HydrateFallback: () => null,
    children: [
      { path: "/", element: <Navigate to={`/g/${GROUP_SLUG}`} replace /> },
      { path: "/g/:groupSlug", lazy: async () => ({ Component: (await loadRecipes()).RecipesPage }) },
      { path: "/g/:groupSlug/r/:slug", lazy: async () => ({ Component: (await loadRecipe()).RecipePage }) },
      { path: "/shopping-lists", lazy: async () => ({ Component: (await loadShopping()).ShoppingPage }) },
      { path: "/household/mealplan/planner/view", lazy: async () => ({ Component: (await loadPlan()).PlanPage }) },
      { path: "/today", lazy: async () => ({ Component: (await loadToday()).TodayPage }) },
      { path: "*", Component: NotFoundPage },
    ],
  },
]);
