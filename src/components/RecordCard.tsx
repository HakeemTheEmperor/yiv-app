import { useState } from "react";
import { Link } from "react-router-dom";
import { Tag } from "./Tag";
import { yiv, type JournalRecord, type RecordKind } from "../sdk";
import styles from "./RecordCard.module.css";

const kindWords: Record<RecordKind, string> = {
  job: "Job",
  contribution: "Contribution",
  project: "Project",
};

/** "12 March 2026", or "March 2026 – June 2026" when a span is recorded. */
function formatDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

// A record as an editorial journal entry: a kind + date eyebrow, the title in
// Fraunces, the note, an optional link out, a "fulfils" tie back to the
// roadmap, and an inline image strip whose thumbnails open in a simple modal
// (no lightbox dependency — decisions/0012).
export function RecordCard({
  record,
  onEdit,
  selectable = false,
  selected = false,
  onSelect,
}: {
  record: JournalRecord;
  onEdit?: () => void;
  /** In select-mode: show a checkbox and a selected outline. */
  selectable?: boolean;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const [zoom, setZoom] = useState<string | null>(null);

  const dates =
    record.endedOn && record.endedOn !== record.occurredOn
      ? `${formatDay(record.occurredOn)} – ${formatDay(record.endedOn)}`
      : formatDay(record.occurredOn);

  return (
    <article className={`${styles.card} ${selectable && selected ? styles.selected : ""}`}>
      <div className={styles.eyebrow}>
        {selectable && (
          <input
            type="checkbox"
            className={styles.pick}
            checked={selected}
            onChange={onSelect}
            aria-label={`Select ${record.title}`}
          />
        )}
        <span className={styles.kind}>{kindWords[record.kind]}</span>
        <span className={styles.date}>{dates}</span>
        {record.theme && <Tag>{record.theme.name}</Tag>}
        {record.source === "github" && (
          <span className={styles.synced} title="Synced from GitHub">
            synced
          </span>
        )}
        {onEdit && (
          <button type="button" className={styles.edit} onClick={onEdit}>
            Edit
          </button>
        )}
      </div>

      <h3 className={styles.title}>{record.title}</h3>

      {record.description && <p className={styles.desc}>{record.description}</p>}

      <div className={styles.links}>
        {record.url && (
          <a className={styles.link} href={record.url} target="_blank" rel="noreferrer">
            {record.url.replace(/^https?:\/\//, "")} ↗
          </a>
        )}
        {record.roadmapItemId && (
          <Link className={styles.fulfils} to="/">
            Fulfilled a roadmap entry
          </Link>
        )}
      </div>

      {record.attachments.length > 0 && (
        <div className={styles.strip}>
          {record.attachments.map((a) => (
            <button
              key={a.id}
              type="button"
              className={styles.thumb}
              onClick={() => setZoom(yiv.attachments.url(a.id))}
              aria-label="View image"
            >
              <img
                src={yiv.attachments.url(a.id)}
                alt=""
                width={a.width ?? undefined}
                height={a.height ?? undefined}
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}

      {zoom && (
        <div className={styles.modal} role="dialog" aria-modal="true" onClick={() => setZoom(null)}>
          <img className={styles.modalImg} src={zoom} alt={record.title} />
        </div>
      )}
    </article>
  );
}
