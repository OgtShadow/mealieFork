import { ActionIcon, Menu, useMantineColorScheme } from "@mantine/core";
import { mdiAccountCircleOutline } from "@mdi/js";
import { useState } from "react";
import { Link } from "react-router";
import { useQueue } from "../api/shoppingQueue.js";
import { useUser } from "../api/user.js";
import { locale, setLocale, t } from "../i18n/i18n.js";
import { ConfirmDialog } from "../ui/ConfirmDialog.jsx";
import { Icon } from "../ui/Icon.jsx";
import { signOut } from "./session.js";

/** Everything that is not one of the four main places. */
export function AccountMenu() {
  const { id, fullName, username, groupSlug, admin } = useUser();
  const waiting = useQueue(id).length;
  const [confirming, setConfirming] = useState(false);
  const { colorScheme, setColorScheme } = useMantineColorScheme();
  const name = fullName || username;
  const links = [
    [`/g/${groupSlug}/cookbooks`, "cookbook.cookbooks"],
    [`/g/${groupSlug}/recipes/finder`, "home.finder.title"],
    [`/g/${groupSlug}/recipes/timeline`, "home.history.title"],
    ["/user/profile", "home.settings.title"],
    admin && ["/admin", "home.settings.admin"],
  ].filter(Boolean);

  return (
    <>
      <Menu position="bottom-end" width={240}>
        <Menu.Target>
          <ActionIcon aria-label={t("home.account", { name })}><Icon path={mdiAccountCircleOutline} /></ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label>{name}</Menu.Label>
          {links.map(([to, label]) => <Menu.Item key={to} component={Link} to={to}>{t(label)}</Menu.Item>)}
          <Menu.Divider />
          <Menu.Label>{t("home.theme.label")}</Menu.Label>
          <Menu.RadioGroup value={colorScheme} onChange={setColorScheme}>
            <Menu.RadioItem value="auto">{t("home.theme.auto")}</Menu.RadioItem>
            <Menu.RadioItem value="light">{t("settings.theme.light")}</Menu.RadioItem>
            <Menu.RadioItem value="dark">{t("settings.theme.dark")}</Menu.RadioItem>
          </Menu.RadioGroup>
          <Menu.Divider />
          <Menu.Label>{t("sidebar.language")}</Menu.Label>
          <Menu.RadioGroup value={locale} onChange={setLocale}>
            {/* Each language in its own name, so people find theirs */}
            <Menu.RadioItem value="pl-PL" lang="pl">Polski</Menu.RadioItem>
            <Menu.RadioItem value="en-US" lang="en">English</Menu.RadioItem>
          </Menu.RadioGroup>
          <Menu.Divider />
          <Menu.Item onClick={waiting > 0 ? () => setConfirming(true) : signOut}>{t("user.logout")}</Menu.Item>
        </Menu.Dropdown>
      </Menu>
      <ConfirmDialog
        opened={confirming}
        title={t("user.logout")}
        text={t("home.shopping.lose-changes", waiting)}
        action={t("user.logout")}
        onConfirm={signOut}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
