import { Button } from "@mantine/core";
import { useState } from "react";
import { t } from "../../i18n/i18n.js";
import { PlanEntryDialog } from "../../shared/PlanEntryDialog.jsx";

export function AddToPlan({ recipe, scale }) {
  const [opened, setOpened] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpened(true)}>{t("home.plan.add-to-plan")}</Button>
      {opened ? <PlanEntryDialog recipe={recipe} scale={scale} onClose={() => setOpened(false)} /> : null}
    </>
  );
}
