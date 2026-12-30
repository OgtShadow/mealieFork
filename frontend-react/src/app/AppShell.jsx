import { ActionIcon, Menu, useComputedColorScheme, useMantineColorScheme } from "@mantine/core";
import { mdiAccountCircleOutline, mdiCalendarWeek, mdiCartOutline, mdiPotSteamOutline, mdiSilverwareForkKnife, mdiWeatherNight, mdiWhiteBalanceSunny } from "@mdi/js";
import { generatePath, NavLink, Outlet, ScrollRestoration } from "react-router";
import { useUser } from "../api/user.js";
import { locale, setLocale, t } from "../i18n/i18n.js";
import { Icon } from "../ui/Icon.jsx";
import classes from "./AppShell.module.css";
import { loadPlan, loadRecipes, loadShopping, loadToday } from "./pages.js";
import { signOut } from "./session.js";

const LINKS = [
  { to: "/g/:groupSlug", label: "home.nav.recipes", icon: mdiSilverwareForkKnife, load: loadRecipes },
  { to: "/shopping-lists", label: "home.nav.shopping", icon: mdiCartOutline, load: loadShopping },
  { to: "/household/mealplan/planner/view", label: "home.nav.plan", icon: mdiCalendarWeek, load: loadPlan },
  { to: "/today", label: "home.nav.today", icon: mdiPotSteamOutline, load: loadToday },
];

export function AppShell() {
  const { groupSlug, fullName, username } = useUser();
  const { setColorScheme } = useMantineColorScheme();
  const dark = useComputedColorScheme("light") === "dark";

  return (
    <>
      <a className={classes.skip} href="#content">{t("home.skip")}</a>
      <header className={classes.header}>
        <span className={classes.brand}>Mealie</span>
        <nav className={classes.nav} aria-label={t("home.nav.label")}>
          {LINKS.map(({ to, label, icon, load }) => (
            <NavLink key={to} to={generatePath(to, { groupSlug })} className={classes.link} onPointerEnter={load} onPointerDown={load} onFocus={load}>
              <Icon path={icon} />
              {t(label)}
            </NavLink>
          ))}
        </nav>
        <ActionIcon className={classes.end} aria-label={t("home.switch-language")} onClick={() => setLocale(locale === "pl-PL" ? "en-US" : "pl-PL")}>
          {locale === "pl-PL" ? "EN" : "PL"}
        </ActionIcon>
        <ActionIcon aria-label={t(dark ? "home.light-mode" : "home.dark-mode")} onClick={() => setColorScheme(dark ? "light" : "dark")}>
          <Icon path={dark ? mdiWhiteBalanceSunny : mdiWeatherNight} />
        </ActionIcon>
        <Menu position="bottom-end">
          <Menu.Target>
            <ActionIcon aria-label={t("home.account", { name: fullName || username })}><Icon path={mdiAccountCircleOutline} /></ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Label>{fullName || username}</Menu.Label>
            <Menu.Item onClick={signOut}>{t("user.logout")}</Menu.Item>
          </Menu.Dropdown>
        </Menu>
      </header>
      <main id="content" className={classes.main} tabIndex={-1}>
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  );
}
