import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ActionIcon, Menu } from "@mantine/core";
import { mdiDotsVertical, mdiDragVertical } from "@mdi/js";
import { useState } from "react";
import { useDeleteEntry, useRandomEntry, useSaveEntry } from "../../api/mealplan.js";
import { t } from "../../i18n/i18n.js";
import { nextDays } from "../../lib/days.js";
import { dayPlace } from "../../lib/mealPlan.js";
import { entryName, MealText } from "../../shared/DayRow.jsx";
import { RandomError } from "../../shared/PlanEntryDialog.jsx";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { Icon } from "../../ui/Icon.jsx";
import classes from "./Entry.module.css";

export function Entry({ entry, place, index, last, onEdit, onStep }) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id: entry.id, data: { place, index } });
  const [deleting, setDeleting] = useState(false);
  const save = useSaveEntry();
  const random = useRandomEntry();
  const remove = useDeleteEntry();
  const name = entryName(entry);
  const { date, endDate, entryType } = entry;

  return (
    <li ref={setNodeRef} className={classes.entry} data-dragging={isDragging} aria-busy={random.isPending || save.isPending} style={{ transform: CSS.Translate.toString(transform), transition }}>
      <span className={classes.handle} aria-hidden="true" {...listeners}><Icon path={mdiDragVertical} /></span>
      <div className={classes.text}>
        <MealText entry={entry} />
        {save.isError ? <ErrorText>{t("home.recipe.save-failed")}</ErrorText> : null}
        {random.isError ? <RandomError error={random.error} /> : null}
      </div>
      <Menu position="bottom-end" width={240}>
        <Menu.Target>
          <ActionIcon aria-label={t("home.plan.actions", { name })} loading={random.isPending || save.isPending}><Icon path={mdiDotsVertical} /></ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          {endDate ? <Menu.Item onClick={() => save.mutate({ entry, changes: dayPlace(nextDays(1)[0]) })}>{t("home.today.cook-today")}</Menu.Item> : null}
          <Menu.Item onClick={onEdit}>{t("home.plan.edit-or-move")}</Menu.Item>
          {index > 0 ? <Menu.Item onClick={() => onStep(-1)}>{t("home.plan.up")}</Menu.Item> : null}
          {last ? null : <Menu.Item onClick={() => onStep(1)}>{t("home.plan.down")}</Menu.Item>}
          {entry.recipe ? <Menu.Item onClick={() => random.mutate({ replaced: entry, date, endDate, entryType })}>{t("home.plan.another")}</Menu.Item> : null}
          <Menu.Divider />
          <Menu.Item color="danger" onClick={() => setDeleting(true)}>{t("home.plan.delete")}</Menu.Item>
        </Menu.Dropdown>
      </Menu>
      <ConfirmDialog
        opened={deleting}
        title={t("home.plan.delete")}
        text={t(entry.recipe ? "home.plan.delete-text" : "home.plan.delete-note-text", { name })}
        action={t("home.plan.delete")}
        loading={remove.isPending}
        error={remove.isError ? t("home.recipe.save-failed") : null}
        onConfirm={() => remove.mutate(entry.id, { onSuccess: () => setDeleting(false) })}
        onClose={() => setDeleting(false)}
      />
    </li>
  );
}
