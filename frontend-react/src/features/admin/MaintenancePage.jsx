import { Button, Text } from "@mantine/core";
import { useState } from "react";
import { useClean, useStorage } from "../../api/admin.js";
import { t } from "../../i18n/i18n.js";
import classes from "../../shared/Settings.module.css";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";
import { PageState } from "../../ui/PageState.jsx";
import { AdminLayout } from "./AdminLayout.jsx";

const SIZES = [["dataDirSize", "home.admin.all-data"], ["recipesDirSize", "home.nav.recipes"], ["backupsDirSize", "home.admin.backups"], ["groupsDirSize", "group.groups"], ["userDirSize", "user.users"], ["tempDirSize", "home.admin.temp"]];
const CLEAN = [["cleanTemp", "home.admin.clean-temp"], ["cleanImages", "home.admin.clean-images", "cleanableImages"], ["cleanRecipeFolders", "home.admin.clean-folders", "cleanableDirs"]];

export function MaintenancePage() {
  return <AdminLayout title={t("home.admin.storage")}><Storage /></AdminLayout>;
}

function Storage() {
  const [chosen, setChosen] = useState(null);
  const clean = useClean();
  return (
    <PageState query={useStorage()}>
      {storage => (
        <>
          <dl className={classes.rows}>
            {SIZES.map(([key, name]) => <div key={key} className={classes.row}><dt>{t(name)}</dt><dd>{storage[key]}</dd></div>)}
          </dl>
          <Text>{t("home.admin.clean-text")}</Text>
          <ul className={classes.rows}>
            {CLEAN.map(([kind, name, count]) => (
              <li key={kind} className={classes.row}>
                <span>{t(name)}{count ? `: ${storage[count]}` : ""}</span>
                <Button variant="outline" color="danger" disabled={count ? storage[count] === 0 : false} onClick={() => setChosen({ kind, name })} aria-label={`${t("home.admin.clean")}: ${t(name)}`}>{t("home.admin.clean")}</Button>
              </li>
            ))}
          </ul>
          <Text role="status">{clean.isSuccess ? t("home.admin.cleaned") : null}</Text>
          <ConfirmDialog
            opened={!!chosen}
            title={chosen ? t(chosen.name) : ""}
            text={t("home.admin.clean-confirm")}
            action={t("home.admin.clean")}
            loading={clean.isPending}
            error={clean.isError ? t("home.crud.delete-failed") : null}
            onConfirm={() => clean.mutate(chosen.kind, { onSuccess: () => setChosen(null) })}
            onClose={() => setChosen(null)}
          />
        </>
      )}
    </PageState>
  );
}
