import { useState } from "react";
import { Button } from "../components";
import {
  useAddNote,
  useDeleteItem,
  useMoveItem,
  useSetStatus,
  useThemes,
  useUpdateItem,
} from "../api/hooks";
import { type Item, type Status } from "../sdk";
import styles from "./editor.module.css";

const statuses: Status[] = ["planned", "in_progress", "done", "dropped"];
const statusLabels: Record<Status, string> = {
  planned: "Planned",
  in_progress: "In progress",
  done: "Done",
  dropped: "Dropped",
};

// The per-entry editor: change fields, status, quarter/date, add a note, or
// delete. Each control calls its mutation hook; the roadmap refetches on
// success so the spread (and any new correction mark) reflects immediately.
export function ItemEditor({ item, onClose }: { item: Item; onClose: () => void }) {
  const themes = useThemes();
  const update = useUpdateItem();
  const move = useMoveItem();
  const setStatus = useSetStatus();
  const addNote = useAddNote();
  const remove = useDeleteItem();

  const [title, setTitle] = useState(item.title);
  const [description, setDescription] = useState(item.description);
  const [themeId, setThemeId] = useState(String(item.theme.id));
  const [moveQuarter, setMoveQuarter] = useState(String(item.targetQuarter));
  const [moveDate, setMoveDate] = useState(item.targetDate ?? "");
  const [note, setNote] = useState("");

  function saveFields() {
    update.mutate({
      id: item.id,
      input: { title: title.trim(), description: description.trim(), themeId: Number(themeId) },
    });
  }

  function applyStatus(next: Status) {
    if (next !== item.status) setStatus.mutate({ id: item.id, status: next });
  }

  function applyMove() {
    const input: { targetQuarter?: number; targetDate?: string | null } = {};
    const q = Number(moveQuarter);
    if (q !== item.targetQuarter) input.targetQuarter = q;
    const current = item.targetDate ?? "";
    if (moveDate !== current) input.targetDate = moveDate === "" ? null : moveDate;
    if (input.targetQuarter === undefined && input.targetDate === undefined) return;
    move.mutate({ id: item.id, input });
  }

  function submitNote() {
    if (note.trim() === "") return;
    addNote.mutate({ id: item.id, body: note.trim() }, { onSuccess: () => setNote("") });
  }

  function del() {
    remove.mutate(item.id, { onSuccess: onClose });
  }

  const anyError = [update, move, setStatus, addNote, remove].find((m) => m.isError);

  return (
    <div className={styles.panel}>
      {/* Fields */}
      <div className={styles.group}>
        <span className={styles.groupTitle}>Edit</span>
        <div className={styles.row}>
          <div className={`${styles.field} ${styles["field--grow"]}`}>
            <label className={styles.label} htmlFor={`t-${item.id}`}>
              Title
            </label>
            <input
              id={`t-${item.id}`}
              className={styles.input}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor={`th-${item.id}`}>
              Theme
            </label>
            <select
              id={`th-${item.id}`}
              className={styles.select}
              value={themeId}
              onChange={(e) => setThemeId(e.target.value)}
            >
              {themes.data?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className={`${styles.field} ${styles["field--grow"]}`}>
          <label className={styles.label} htmlFor={`d-${item.id}`}>
            Description
          </label>
          <input
            id={`d-${item.id}`}
            className={styles.input}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className={styles.actions}>
          <Button variant="secondary" onClick={saveFields} disabled={update.isPending}>
            {update.isPending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </div>

      {/* Status */}
      <div className={styles.group}>
        <span className={styles.groupTitle}>Status</span>
        <div className={styles.actions}>
          {statuses.map((s) => (
            <Button
              key={s}
              variant={s === item.status ? "primary" : "secondary"}
              onClick={() => applyStatus(s)}
              disabled={setStatus.isPending}
            >
              {statusLabels[s]}
            </Button>
          ))}
        </div>
      </div>

      {/* Move */}
      <div className={styles.group}>
        <span className={styles.groupTitle}>Move</span>
        <div className={styles.row}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor={`q-${item.id}`}>
              Quarter
            </label>
            <select
              id={`q-${item.id}`}
              className={styles.select}
              value={moveQuarter}
              onChange={(e) => setMoveQuarter(e.target.value)}
            >
              {[1, 2, 3, 4].map((q) => (
                <option key={q} value={q}>
                  Q{q}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor={`md-${item.id}`}>
              Target date
            </label>
            <input
              id={`md-${item.id}`}
              type="date"
              className={styles.input}
              value={moveDate}
              onChange={(e) => setMoveDate(e.target.value)}
            />
          </div>
          <Button variant="secondary" onClick={applyMove} disabled={move.isPending}>
            {move.isPending ? "Moving…" : "Move"}
          </Button>
        </div>
      </div>

      {/* Note */}
      <div className={styles.group}>
        <span className={styles.groupTitle}>Add a note</span>
        <div className={styles.row}>
          <div className={`${styles.field} ${styles["field--grow"]}`}>
            <input
              className={styles.input}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="A dated note for the margin…"
            />
          </div>
          <Button variant="secondary" onClick={submitNote} disabled={addNote.isPending || note.trim() === ""}>
            {addNote.isPending ? "Adding…" : "Add note"}
          </Button>
        </div>
      </div>

      {anyError && <p className={styles.error}>{(anyError.error as Error).message}</p>}

      <div className={styles.actions}>
        <button type="button" className={styles.danger} onClick={del} disabled={remove.isPending}>
          Delete entry
        </button>
        <span className={styles.spacer} />
        <Button variant="ghost" onClick={onClose}>
          Done
        </Button>
      </div>
    </div>
  );
}
