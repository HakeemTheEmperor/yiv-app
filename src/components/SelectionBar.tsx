import type { Status, Theme } from "../sdk";
import { Button } from "./Button";
import styles from "./SelectionBar.module.css";

export interface SelectionBarProps {
  /** Number currently selected. */
  count: number;
  /** Number selectable in the current view (for "Select all (N)"). */
  total: number;
  allSelected: boolean;
  onSelectAll: () => void;
  onClear: () => void;
  onDone: () => void;
  onDelete: () => void;
  /** Re-theme picker (hidden on a sealed edition). */
  themes?: Theme[];
  onSetTheme?: (themeId: number) => void;
  /** Set-status picker (items only; hidden on a sealed edition). */
  statuses?: { value: Status; label: string }[];
  onSetStatus?: (status: Status) => void;
  /** A sealed edition hides the mutating actions but keeps delete (which
   *  skips + reports the sealed rows). */
  sealed?: boolean;
  busy?: boolean;
  error?: string | null;
}

// The sticky action bar shown while select-mode is on: the count, select-all /
// clear, the mutating pickers (hidden on a sealed edition), delete, and done.
export function SelectionBar({
  count,
  total,
  allSelected,
  onSelectAll,
  onClear,
  onDone,
  onDelete,
  themes,
  onSetTheme,
  statuses,
  onSetStatus,
  sealed = false,
  busy = false,
  error,
}: SelectionBarProps) {
  const none = count === 0;
  return (
    <div className={styles.bar} role="toolbar" aria-label="Bulk actions">
      <span className={styles.count}>
        <strong>{count}</strong> selected
        {error && <span className={styles.error}>{error}</span>}
      </span>

      <div className={styles.group}>
        <button type="button" className={styles.link} onClick={onSelectAll} disabled={allSelected || total === 0}>
          Select all ({total})
        </button>
        <button type="button" className={styles.link} onClick={onClear} disabled={none}>
          Clear
        </button>
      </div>

      <div className={styles.group}>
        {!sealed && statuses && onSetStatus && (
          <select
            className={styles.select}
            value=""
            disabled={none || busy}
            onChange={(e) => {
              if (e.target.value) onSetStatus(e.target.value as Status);
              e.target.value = "";
            }}
            aria-label="Set status"
          >
            <option value="">Set status…</option>
            {statuses.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        )}

        {!sealed && themes && onSetTheme && (
          <select
            className={styles.select}
            value=""
            disabled={none || busy}
            onChange={(e) => {
              if (e.target.value) onSetTheme(Number(e.target.value));
              e.target.value = "";
            }}
            aria-label="Set theme"
          >
            <option value="">Re-theme…</option>
            {themes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        )}

        <button type="button" className={styles.delete} onClick={onDelete} disabled={none || busy}>
          Delete
        </button>
        <Button variant="secondary" onClick={onDone}>
          Done
        </Button>
      </div>
    </div>
  );
}
