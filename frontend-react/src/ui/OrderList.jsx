import { closestCenter, DndContext, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ActionIcon, VisuallyHidden } from "@mantine/core";
import { mdiArrowDown, mdiArrowUp, mdiDragVertical } from "@mdi/js";
import { useState } from "react";
import { t } from "../i18n/i18n.js";
import { Icon } from "./Icon.jsx";
import classes from "./OrderList.module.css";

/**
 * Sets the order of rows: { id, name, color }. People drag a row, or use its buttons with a keyboard
 * or a screen reader. `onMove` gets the ids in the new order.
 */
export function OrderList({ rows, onMove }) {
  const [moved, setMoved] = useState(null);
  const sensors = useSensors(useSensor(PointerSensor));
  const ids = rows.map(row => row.id);
  const move = (from, to) => {
    if (to < 0 || to >= rows.length || from === to) return;
    setMoved({ name: rows[from].name, place: to + 1 });
    onMove(arrayMove(ids, from, to));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => over && move(ids.indexOf(active.id), ids.indexOf(over.id))}
      // The handle is only for a pointer, so the instructions for the keyboard would be wrong
      accessibility={{ screenReaderInstructions: { draggable: "" }, announcements: SILENT }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ol className={classes.list}>
          {rows.map((row, index) => (
            <Row key={row.id} row={row} first={index === 0} last={index === rows.length - 1} onStep={step => move(index, index + step)} />
          ))}
        </ol>
      </SortableContext>
      <VisuallyHidden role="status">{moved ? t("home.order.moved", { ...moved, count: rows.length }) : null}</VisuallyHidden>
    </DndContext>
  );
}

const nothing = () => undefined;
const SILENT = { onDragStart: nothing, onDragOver: nothing, onDragEnd: nothing, onDragCancel: nothing };

function Row({ row, first, last, onStep }) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id: row.id });
  // The browser drops the focus from a button when its row moves
  const step = (event, by) => {
    const button = event.currentTarget;
    onStep(by);
    requestAnimationFrame(() => button.focus());
  };
  return (
    <li ref={setNodeRef} className={classes.row} data-dragging={isDragging} style={{ transform: CSS.Translate.toString(transform), transition }}>
      <span className={classes.handle} aria-hidden="true" {...listeners}><Icon path={mdiDragVertical} /></span>
      {/* The color is chosen by the user, so it is data, not a token */}
      {row.color ? <span className={classes.dot} style={{ backgroundColor: row.color }} /> : null}
      <span className={classes.name}>{row.name}</span>
      {/* aria-disabled keeps the focus on a button that has just reached the end */}
      <ActionIcon aria-disabled={first} data-disabled={first || undefined} aria-label={t("home.order.up", { name: row.name })} onClick={event => step(event, -1)}><Icon path={mdiArrowUp} /></ActionIcon>
      <ActionIcon aria-disabled={last} data-disabled={last || undefined} aria-label={t("home.order.down", { name: row.name })} onClick={event => step(event, 1)}><Icon path={mdiArrowDown} /></ActionIcon>
    </li>
  );
}
