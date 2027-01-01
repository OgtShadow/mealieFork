import { Button } from "@mantine/core";
import { mdiCalendarWeek, mdiCartOutline, mdiPotSteamOutline, mdiSilverwareForkKnife } from "@mdi/js";
import { generatePath, Link, NavLink, Outlet, ScrollRestoration, useLocation } from "react-router";
import { useShoppingSync } from "../api/shoppingSync.js";
import { useUser } from "../api/user.js";
import { t } from "../i18n/i18n.js";
import { Icon } from "../ui/Icon.jsx";
import { UnsavedGuard } from "../ui/UnsavedGuard.jsx";
import { AccountMenu } from "./AccountMenu.jsx";
import classes from "./AppShell.module.css";
import { loadPlan, loadRecipes, loadShopping, loadToday } from "./pages.js";

const LINKS = [
  { to: "/g/:groupSlug", label: "home.nav.recipes", icon: mdiSilverwareForkKnife, load: loadRecipes },
  { to: "/shopping-lists", label: "home.nav.shopping", icon: mdiCartOutline, load: loadShopping },
  { to: "/household/mealplan/planner/view", label: "home.nav.plan", icon: mdiCalendarWeek, load: loadPlan },
  { to: "/today", label: "home.nav.today", icon: mdiPotSteamOutline, load: loadToday },
];

/** Loads the code of a page early. When that fails, the click tries again and shows the error. */
const preload = load => () => void load().catch(() => {});

export function AppShell() {
  const user = useUser();
  useShoppingSync();
  const { pathname, search } = useLocation();

  return (
    <>
      <a className={classes.skip} href="#content">{t("home.skip")}</a>
      <header className={classes.header}>
        <div className={classes.bar}>
          <Link className={classes.brand} to="/">Mealie</Link>
          {user ? (
            <>
              <nav className={classes.nav} aria-label={t("home.nav.label")}>
                {LINKS.map(({ to, label, icon, load }) => (
                  <NavLink
                    key={to}
                    to={generatePath(to, { groupSlug: user.groupSlug })}
                    className={classes.link}
                    onPointerEnter={preload(load)}
                    onPointerDown={preload(load)}
                    onFocus={preload(load)}
                  >
                    <Icon path={icon} />
                    {t(label)}
                  </NavLink>
                ))}
              </nav>
              <AccountMenu />
            </>
          ) : (
            <Button component={Link} variant="outline" to={`/login?redirect=${encodeURIComponent(pathname + search)}`}>{t("home.login.submit")}</Button>
          )}
        </div>
      </header>
      <main id="content" className={classes.main} tabIndex={-1}>
        <Outlet />
      </main>
      <UnsavedGuard />
      <ScrollRestoration />
    </>
  );
}
