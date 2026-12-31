import { useEffect, useState } from "react";
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button, EntryRow, SectionHeader } from "../components";
import { useReorderQuarter } from "../api/hooks";
import { useEdition } from "../app/edition";
import type { Selection } from "../app/selection";
import type { Item, Quarter } from "../sdk";
import { toEntryProps } from "./entryView";
import { AddEntryForm } from "./AddEntryForm";
import { ItemEditor } from "./ItemEditor";
import roadmap from "./Roadmap.module.css";
import ed from "./editor.module.css";

// A quarter section with its entries drag-reorderable (dnd-kit) and an inline
// add form. Reorder is optimistic: the new order shows at once and persists via
// POST /api/quarters/{q}/reorder; the roadmap refetches on success.
export function SortableQuarter({
  quarter,
  readOnly = false,
  selection,
}: {
  quarter: Quarter;
  readOnly?: boolean;
  /** When select-mode is active, entries show checkboxes and drag/add are off. */
  selection?: Selection;
}) {
  const reorder = useReorderQuarter();
  const { year } = useEdition();
  const [adding, setAdding] = useState(false);
  const [order, setOrder] = useState<string[]>(() => quarter.items.map((i) => i.id));

  // Resync local order whenever the server's set of items changes.
  const serverIds = quarter.items.map((i) => i.id).join(",");
  useEffect(() => {
    setOrder(quarter.items.map((i) => i.id));
  }, [serverIds]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const byId = new Map(quarter.items.map((i) => [i.id, i]));
  const ordered = order.map((id) => byId.get(id)).filter((i): i is Item => Boolean(i));

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const next = arrayMove(order, order.indexOf(String(active.id)), order.indexOf(String(over.id)));
    setOrder(next);
    reorder.mutate({ quarter: quarter.n, orderedIds: next, year });
  }

  const count = `${quarter.items.length} ${quarter.items.length === 1 ? "entry" : "entries"}`;

  // Select-mode (v1.6) takes precedence over both the editable and read-only
  // renders: entries show a checkbox, with no drag handle or add form. It works
  // on a sealed edition too (delete there skips + reports the sealed rows).
  if (selection?.active) {
    return (
      <section className={roadmap.qtr}>
        <SectionHeader label={quarter.label} months={quarter.months} count={count} />
        {ordered.length === 0 ? (
          <p className={roadmap.empty}>Nothing in this quarter.</p>
        ) : (
          ordered.map((item) => (
            <EntryRow
              key={item.id}
              {...toEntryProps(item)}
              selectable
              selected={selection.isSelected(item.id)}
              onSelect={() => selection.toggle(item.id)}
            />
          ))
        )}
      </section>
    );
  }

  // A sealed edition is read-only: entries render without drag, inline editing,
  // or the add form (the server also rejects writes with 409 sealed).
  if (readOnly) {
    return (
      <section className={roadmap.qtr}>
        <SectionHeader label={quarter.label} months={quarter.months} count={count} />
        {ordered.length === 0 ? (
          <p className={roadmap.empty}>Nothing was planned for this quarter.</p>
        ) : (
          ordered.map((item) => <EntryRow key={item.id} {...toEntryProps(item)} />)
        )}
      </section>
    );
  }

  return (
    <section className={roadmap.qtr}>
      <SectionHeader label={quarter.label} months={quarter.months} count={count} />

      {ordered.length === 0 && !adding && (
        <p className={roadmap.empty}>Nothing planned yet — add the first entry below.</p>
      )}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          {ordered.map((item) => (
            <SortableEntry key={item.id} item={item} />
          ))}
        </SortableContext>
      </DndContext>

      {reorder.isError && (
        <p className={roadmap.reorderError} role="alert">
          Couldn't save the new order — it's been put back. Try again.
        </p>
      )}

      {adding ? (
        <AddEntryForm quarter={quarter.n} onClose={() => setAdding(false)} />
      ) : (
        <div className={roadmap.addRow}>
          <Button variant="ghost" onClick={() => setAdding(true)}>
            + Add entry
          </Button>
        </div>
      )}
    </section>
  );
}

function SortableEntry({ item }: { item: Item }) {
  const [editing, setEditing] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <EntryRow
        {...toEntryProps(item)}
        actions={
          <span className={ed.actions}>
            <button
              type="button"
              className={ed.handle}
              aria-label="Drag to reorder"
              {...attributes}
              {...listeners}
            >
              ⠿
            </button>
            <button type="button" className={ed.entryAction} onClick={() => setEditing((v) => !v)}>
              {editing ? "Close" : "Edit"}
            </button>
          </span>
        }
      />
      {editing && <ItemEditor item={item} onClose={() => setEditing(false)} />}
    </div>
  );
}
