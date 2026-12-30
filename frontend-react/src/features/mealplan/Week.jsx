import { DndContext, PointerSensor, pointerWithin, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Button } from "@mantine/core";
import { mdiPlus } from "@mdi/js";
import { useState } from "react";
import { useMoveEntry } from "../../api/mealplan.js";
import { formatWeekday, t } from "../../i18n/i18n.js";
import { addDays } from "../../lib/days.js";
import { dayPlace, entriesIn, weekEntries, weekPlace } from "../../lib/mealPlan.js";
import { DayRow, Days, Meals, NoMeals } from "../../shared/DayRow.jsx";
import { PlanEntryDialog } from "../../shared/PlanEntryDialog.jsx";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { Icon } from "../../ui/Icon.jsx";
import { Entry } from "./Entry.jsx";

const nothing = () => undefined;
// The handle is only for a pointer. With a keyboard or a screen reader people use the menu of an entry.
const ACCESSIBILITY = {
  screenReaderInstructions: { draggable: "" },
  announcements: { onDragStart: nothing, onDragOver: nothing, onDragEnd: nothing, onDragCancel: nothing },
};

/** Drops on the entry under the pointer, or on its day when there is none. Entries have numbers as ids. */
function findTarget(args) {
  const hits = pointerWithin(args);
  const entry = hits.find(({ id }) => typeof id === "number");
  return entry ? [entry] : hits;
}

export function Week({ start, entries }) {
  const { move, isError } = useMoveEntry(start, addDays(start, 6));
  // { entry } to change it, { place } to add a new one
  const [dialog, setDialog] = useState(null);
  const sensors = useSensors(useSensor(PointerSensor));
  const week = weekPlace(start);
  const days = [0, 1, 2, 3, 4, 5, 6].map(count => dayPlace(addDays(start, count)));

  const drop = ({ active, over }) => {
    if (!over || over.id === active.id) return;
    const { place, index } = over.data.current;
    move(active.id, place, index);
  };
  const rowProps = { onAdd: place => setDialog({ place }), onEdit: entry => setDialog({ entry }), onMove: move };

  return (
    <DndContext sensors={sensors} collisionDetection={findTarget} onDragEnd={drop} accessibility={ACCESSIBILITY}>
      {isError ? <ErrorText>{t("home.recipe.save-failed")}</ErrorText> : null}
      <Days>
        {days.map(place => <Place key={place.date} place={place} entries={entriesIn(entries, place)} name={formatWeekday(place.date)} {...rowProps} />)}
        {/* Also entries of a week that starts on another day, from before a change of the settings */}
        <Place place={week} entries={weekEntries(entries, start, week.endDate)} title={t("home.plan.whole-week")} name={t("home.plan.whole-week")} {...rowProps} />
      </Days>
      {dialog ? <PlanEntryDialog {...dialog} onClose={() => setDialog(null)} /> : null}
    </DndContext>
  );
}

/** A day or the whole week */
function Place({ place, entries, title, name, onAdd, onEdit, onMove }) {
  const { setNodeRef, isOver } = useDroppable({ id: title ? "week" : place.date, data: { place, index: entries.length } });
  return (
    <DayRow ref={setNodeRef} date={place.date} title={title} data-over={isOver}>
      <SortableContext items={entries.map(({ id }) => id)} strategy={verticalListSortingStrategy}>
        {entries.length > 0 ? (
          <Meals>
            {entries.map((entry, index) => (
              <Entry
                key={entry.id}
                entry={entry}
                place={place}
                index={index}
                last={index === entries.length - 1}
                onEdit={() => onEdit(entry)}
                onStep={step => onMove(entry.id, place, index + step)}
              />
            ))}
          </Meals>
        ) : <NoMeals />}
      </SortableContext>
      <div>
        <Button variant="subtle" leftSection={<Icon path={mdiPlus} />} aria-label={t("home.plan.add-to", { day: name })} onClick={() => onAdd(place)}>
          {t("home.plan.add")}
        </Button>
      </div>
    </DayRow>
  );
}
