// One loader per page, shared by the router and by preloading in the navigation.
export const loadRecipes = () => import("../features/recipes/RecipesPage.jsx");
export const loadRecipe = () => import("../features/recipes/RecipePage.jsx");
export const loadCreateRecipe = () => import("../features/recipes/create/CreatePage.jsx");
export const loadSharedRecipe = () => import("../features/recipes/SharedRecipePage.jsx");
export const loadShopping = () => import("../features/shopping/ShoppingPage.jsx");
export const loadShoppingIndex = () => import("../features/shopping/ShoppingIndexPage.jsx");
export const loadShoppingCategories = () => import("../features/shopping/CategoriesPage.jsx");
export const loadCategoryContents = () => import("../features/shopping/ContentsPage.jsx");
export const loadShoppingProducts = () => import("../features/shopping/ProductsPage.jsx");
export const loadPlan = () => import("../features/mealplan/PlanPage.jsx");
export const loadToday = () => import("../features/today/TodayPage.jsx");
export const loadFinder = () => import("../features/recipes/FinderPage.jsx");
export const loadTimeline = () => import("../features/recipes/TimelinePage.jsx");
export const loadOrganizers = () => import("../features/recipes/OrganizersPage.jsx");
export const loadCookbooks = () => import("../features/cookbooks/CookbooksPage.jsx");
export const loadSettings = () => import("../features/settings/index.js");
export const loadAdmin = () => import("../features/admin/index.js");
