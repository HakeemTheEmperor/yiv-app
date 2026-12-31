import type { ReactNode } from "react";
import type { Status } from "../sdk";
import { CorrectionMark, StatusMarker, statusWords } from "./StatusMarker";
import { Tag } from "./Tag";
import styles from "./EntryRow.module.css";

export interface EntryRowProps {
  title: string;
  theme: string;
  status: Status;
  description?: string;
  /** Overrides the status word in the meta row (e.g. "Moved to Q4" on a slip). */
  statusLabel?: string;
  /** Present when the item has slipped; drives the correction mark + moved status. */
  slip?: { from: string; to: string; pulledIn?: boolean };
  /** An optional marginal note (date + text). */
  note?: { date: string; text: string };
  /** Trailing controls (e.g. edit/move actions in p-204). */
  actions?: ReactNode;
  /** In select-mode (v1.6): show a checkbox and a selected outline. */
  selectable?: boolean;
  selected?: boolean;
  onSelect?: () => void;
}

/**
 * EntryRow is one roadmap item as an editorial entry: a status ring, the title
 * (struck through when dropped), theme + status meta, description, the
 * correction mark when it slipped, and an optional note in the margin.
 */
export function EntryRow({
  title,
  theme,
  status,
  description,
  statusLabel,
  slip,
  note,
  actions,
  selectable = false,
  selected = false,
  onSelect,
}: EntryRowProps) {
  const dropped = status === "dropped";
  return (
    <article className={`${styles.entry} ${selectable && selected ? styles.selected : ""}`}>
      <div className={styles.main}>
        <div className={styles.titleRow}>
          {selectable && (
            <input
              type="checkbox"
              className={styles.pick}
              checked={selected}
              onChange={onSelect}
              aria-label={`Select ${title}`}
            />
          )}
          <span className={styles.markerAlign}>
            <StatusMarker status={status} />
          </span>
          <h3 className={`${styles.title} ${dropped ? styles.titleDropped : ""}`}>{title}</h3>
          {actions && <span className={styles.actions}>{actions}</span>}
        </div>

        <div className={styles.meta}>
          <Tag>{theme}</Tag>
          <span className={`${styles.status} ${slip ? styles.statusMoved : ""}`}>
            {statusLabel ?? statusWords[status]}
          </span>
        </div>

        {slip && (
          <div className={styles.correction}>
            <CorrectionMark from={slip.from} to={slip.to} pulledIn={slip.pulledIn} />
          </div>
        )}

        {description && <p className={styles.desc}>{description}</p>}
      </div>

      {note && (
        <aside className={styles.marginNote}>
          <span className={styles.noteDate}>{note.date}</span>
          <span className={styles.noteText}>{note.text}</span>
        </aside>
      )}
    </article>
  );
}
