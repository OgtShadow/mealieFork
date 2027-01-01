import { Anchor, Stack, Text, Title } from "@mantine/core";
import { Link } from "react-router";
import { t } from "../i18n/i18n.js";
import { PageTitle } from "../ui/PageTitle.jsx";
import classes from "./Settings.module.css";

/** A page of the settings with the way back. `admin` is for the pages of the administrator. */
export function SettingsLayout({ title, text, admin = false, children }) {
  return (
    <Stack gap="lg" maw="var(--width-text)">
      <div>
        <Anchor className={classes.link} component={Link} to={admin ? "/admin" : "/user/profile"}>{t(admin ? "home.settings.admin" : "home.settings.title")}</Anchor>
        <PageTitle>{title}</PageTitle>
      </div>
      {text ? <Text>{text}</Text> : null}
      {children}
    </Stack>
  );
}

export function Section({ title, text, children }) {
  return (
    <Stack gap="md" component="section">
      <Title order={2}>{title}</Title>
      {text ? <Text c="dimmed">{text}</Text> : null}
      {children}
    </Stack>
  );
}

export const LinkList = ({ links }) => (
  <ul className={classes.links}>
    {links.map(([to, name]) => <li key={to}><Anchor className={classes.link} component={Link} to={to}>{name}</Anchor></li>)}
  </ul>
);
