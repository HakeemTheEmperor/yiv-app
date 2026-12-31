import { useMemo, useState } from "react";
import { Button, RecordCard, StateNote } from "../components";
import { useRecords, useThemes } from "../api/hooks";
import { useEdition } from "../app/edition";
import { RecordForm } from "./RecordForm";
import { GithubPanel } from "./GithubPanel";
import type { JournalRecord, RecordKind } from "../sdk";
import styles from "./Journal.module.css";

const kinds: { value: RecordKind; label: string }[] = [
  { value: "job", label: "Jobs" },
  { value: "contribution", label: "Contributions" },
  { value: "project", label: "Projects" },
];

/** Full month name for a "YYYY-MM" key. */
function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(undefined, {
    month: "long",
    timeZone: "UTC",
  });
}

// The journal: the year's records read reverse-chronologically from
// /api/records, grouped by month, filterable by kind and theme. The year comes
// from the shared edition context, so the switcher scopes this surface too.
export default function Journal() {
  const { year, readOnly } = useEdition();
  const themes = useThemes();

  const [kind, setKind] = useState<RecordKind | "">("");
  const [themeId, setThemeId] = useState<number | "">("");
  // The record form, as a modal: `true` to add, a record to edit, null closed.
  // Records are append-only even when the plan is sealed, so adding stays open;
  // editing an existing record is hidden on a sealed edition (the server would
  // reject it with 409 sealed anyway).
  const [form, setForm] = useState<true | JournalRecord | null>(null);

  const records = useRecords({
    year,
    kind: kind || undefined,
    themeId: themeId === "" ? undefined : themeId,
  });

  // Group reverse-chron by month. Sorting first keeps the month order and the
  // within-month order both newest-first regardless of the server's order.
  const groups = useMemo(() => {
    const recs = [...(records.data ?? [])].sort((a, b) =>
      b.occurredOn.localeCompare(a.occurredOn),
    );
    const byMonth = new Map<string, JournalRecord[]>();
    for (const r of recs) {
      const key = r.occurredOn.slice(0, 7);
      const bucket = byMonth.get(key);
      if (bucket) bucket.push(r);
      else byMonth.set(key, [r]);
    }
    return [...byMonth.entries()];
  }, [records.data]);

  return (
    <section>
      <div className={styles.topRow}>
        <p className={styles.dek}>
          The year as it was lived — the jobs, contributions, and projects, in
          the order they happened.
        </p>
        <Button variant="primary" onClick={() => setForm(true)}>
          + Add record
        </Button>
      </div>

      <GithubPanel />

      <div className={styles.filters} role="group" aria-label="Filters">
        <label className={styles.filter}>
          <span className={styles.filterLabel}>Kind</span>
          <select
            className={styles.select}
            value={kind}
            onChange={(e) => setKind(e.target.value as RecordKind | "")}
          >
            <option value="">All kinds</option>
            {kinds.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.filter}>
          <span className={styles.filterLabel}>Theme</span>
          <select
            className={styles.select}
            value={themeId}
            onChange={(e) => setThemeId(e.target.value === "" ? "" : Number(e.target.value))}
          >
            <option value="">All themes</option>
            {themes.data?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {records.isLoading && (
        <StateNote kind="loading" title="Turning the pages…">
          Reading this year's journal.
        </StateNote>
      )}

      {records.isError && (
        <StateNote
          kind="error"
          title="The journal wouldn't load."
          action={<Button onClick={() => records.refetch()}>Try again</Button>}
        >
          Something went wrong reaching the server. Check your connection and try
          again.
        </StateNote>
      )}

      {records.isSuccess && groups.length === 0 && (
        <StateNote kind="empty" title="Nothing recorded yet.">
          {kind || themeId !== ""
            ? "No records match these filters for this year."
            : "As the year fills with work — jobs, contributions, projects — it will read here, newest first."}
        </StateNote>
      )}

      {groups.map(([key, recs]) => (
        <div key={key} className={styles.month}>
          <h2 className={styles.monthHead}>{monthLabel(key)}</h2>
          {recs.map((r) => (
            <RecordCard
              key={r.id}
              record={r}
              onEdit={readOnly ? undefined : () => setForm(r)}
            />
          ))}
        </div>
      ))}

      {form && (
        <RecordForm
          record={form === true ? undefined : form}
          onClose={() => setForm(null)}
        />
      )}
    </section>
  );
}
