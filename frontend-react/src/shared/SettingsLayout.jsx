import { Anchor, Stack, Text, Title } from "@mantine/core";
import { mdiChevronLeft } from "@mdi/js";
import { Link, useLocation } from "react-router";
import { useUser } from "../api/user.js";
import { t } from "../i18n/i18n.js";
import { Icon } from "../ui/Icon.jsx";
import { PageTitle } from "../ui/PageTitle.jsx";
import classes from "./Settings.module.css";
import { ADMIN_PAGES, findPage, settingsPages } from "./settingsPages.js";

/** A page of the settings with the way back: `back` is { to, name }. `admin` is for the pages of the administrator. */
export function SettingsLayout({ title, text, admin = false, back = { to: admin ? "/admin" : "/user/profile", name: t(admin ? "home.settings.admin" : "home.settings.title") }, children }) {
  return (
    <div className={classes.layout}>
      <SettingsNav admin={admin} />
      <Stack gap="lg" className={classes.content}>
        <div>
          <Anchor className={classes.back} component={Link} to={back.to}>
            <Icon path={mdiChevronLeft} />
            {back.name}
          </Anchor>
          <PageTitle>{title}</PageTitle>
          {text ? <Text c="dimmed" mt="xs">{text}</Text> : null}
        </div>
        {children}
      </Stack>
    </div>
  );
}

/** On a wide screen all settings stay next to the open one. A phone has the list on its own page. */
function SettingsNav({ admin }) {
  const user = useUser();
  const { pathname } = useLocation();
  const groups = admin ? [{ title: "home.settings.admin", pages: ADMIN_PAGES }] : settingsPages(user);
  const current = findPage(groups.flatMap(({ pages }) => pages), pathname);
  return (
    <nav className={classes.nav} aria-label={t("home.settings.title")}>
      {groups.map(({ title, pages }) => {
        const inside = pages.filter(({ outside }) => !outside);
        return inside.length === 0 ? null : (
          <div key={title}>
            <p className={classes.navTitle}>{t(title)}</p>
            <ul className={classes.links}>
              {inside.map(page => (
                <li key={page.to}>
                  <Link className={classes.navLink} to={page.to} aria-current={page === current ? "page" : undefined}>
                    <Icon path={page.icon} />
                    {t(page.name)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

export function Section({ title, text, children }) {
  return (
    <Stack gap="md" component="section" className={classes.section}>
      <div>
        <Title order={2} fz="lg">{title}</Title>
        {text ? <Text c="dimmed">{text}</Text> : null}
      </div>
      {children}
    </Stack>
  );
}

export const LinkList = ({ links }) => (
  <ul className={classes.links}>
    {links.map(([to, name]) => <li key={to}><Anchor className={classes.link} component={Link} to={to}>{name}</Anchor></li>)}
  </ul>
);
