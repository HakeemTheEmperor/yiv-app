import { useState } from "react";
import { Button } from "../components";
import { useCreateItem, useThemes } from "../api/hooks";
import { useEdition } from "../app/edition";
import styles from "./editor.module.css";

// Inline form to add an entry to a given quarter. Theme is required (from
// /api/themes); the quarter is fixed by where the form was opened.
export function AddEntryForm({ quarter, onClose }: { quarter: number; onClose: () => void }) {
  const themes = useThemes();
  const create = useCreateItem();
  const { year } = useEdition();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [themeId, setThemeId] = useState("");
  const [targetDate, setTargetDate] = useState("");

  const canSubmit = title.trim() !== "" && themeId !== "" && !create.isPending;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    create.mutate(
      {
        input: {
          title: title.trim(),
          description: description.trim(),
          themeId: Number(themeId),
          targetQuarter: quarter,
          targetDate: targetDate || undefined,
        },
        year,
      },
      { onSuccess: onClose },
    );
  }

  return (
    <form className={styles.panel} onSubmit={submit}>
      <div className={styles.row}>
        <div className={`${styles.field} ${styles["field--grow"]}`}>
          <label className={styles.label} htmlFor="add-title">
            Title
          </label>
          <input
            id="add-title"
            className={styles.input}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="A thing to do this quarter"
            autoFocus
          />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="add-theme">
            Theme
          </label>
          <select
            id="add-theme"
            className={styles.select}
            value={themeId}
            onChange={(e) => setThemeId(e.target.value)}
          >
            <option value="">Choose a theme…</option>
            {themes.data?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="add-date">
            Target date
          </label>
          <input
            id="add-date"
            type="date"
            className={styles.input}
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />
        </div>
      </div>

      <div className={`${styles.field} ${styles["field--grow"]}`}>
        <label className={styles.label} htmlFor="add-desc">
          Description
        </label>
        <input
          id="add-desc"
          className={styles.input}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What does done look like?"
        />
      </div>

      {create.isError && <p className={styles.error}>{(create.error as Error).message}</p>}

      <div className={styles.actions}>
        <Button type="submit" variant="primary" disabled={!canSubmit}>
          {create.isPending ? "Adding…" : "Add entry"}
        </Button>
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
