import { useMemo, useState } from "react";
import {
  Button,
  ConfirmDialog,
  RecordCard,
  SelectionBar,
  StateNote,
  Toast,
} from "../components";
import {
  useBulkDeleteRecords,
  useBulkSetRecordTheme,
  useRecords,
  useThemes,
} from "../api/hooks";
import { useEdition } from "../app/edition";
import { useSelection } from "../app/selection";
import { RecordForm } from "./RecordForm";
import { GithubPanel } from "./GithubPanel";
import { YivError, type JournalRecord, type RecordKind } from "../sdk";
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

/** A delete deferred behind the undo toast: the records it will remove. */
interface PendingDelete {
  ids: string[];
  count: number;
  synced: number;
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

  // --- select-mode + bulk actions (v1.6) ------------------------------------
  const sel = useSelection(`journal:${year}`);
  const bulkDelete = useBulkDeleteRecords();
  const bulkTheme = useBulkSetRecordTheme();
  const [pending, setPending] = useState<PendingDelete | null>(null);
  const [confirming, setConfirming] = useState<PendingDelete | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [barError, setBarError] = useState<string | null>(null);

  // Group reverse-chron by month. Sorting first keeps the month order and the
  // within-month order both newest-first regardless of the server's order.
  const sorted = useMemo(
    () => [...(records.data ?? [])].sort((a, b) => b.occurredOn.localeCompare(a.occurredOn)),
    [records.data],
  );
  const groups = useMemo(() => {
    const byMonth = new Map<string, JournalRecord[]>();
    for (const r of sorted) {
      const key = r.occurredOn.slice(0, 7);
      const bucket = byMonth.get(key);
      if (bucket) bucket.push(r);
      else byMonth.set(key, [r]);
    }
    return [...byMonth.entries()];
  }, [sorted]);

  const visibleIds = sorted.map((r) => r.id);
  const selectedIds = visibleIds.filter((id) => sel.isSelected(id));

  function askDelete() {
    const synced = sorted.filter((r) => sel.isSelected(r.id) && r.source === "github").length;
    setBarError(null);
    setConfirming({ ids: selectedIds, count: selectedIds.length, synced });
  }

  function commitDelete(p: PendingDelete) {
    bulkDelete.mutate(
      { ids: p.ids, year },
      {
        onSuccess: (res) => {
          const skipped = res.skipped.length ? `, ${res.skipped.length} skipped — sealed` : "";
          setResult(`${res.done} deleted${skipped}`);
          setPending(null);
          sel.exit();
        },
        onError: (err) => {
          setPending(null);
          setBarError(err instanceof Error ? err.message : "Delete failed");
        },
      },
    );
  }

  function reTheme(id: number) {
    setBarError(null);
    bulkTheme.mutate(
      { ids: selectedIds, themeId: id },
      {
        onSuccess: (res) => {
          setResult(`${res.done} re-themed`);
          sel.exit();
        },
        onError: (err) => {
          if (err instanceof YivError && err.code === "sealed") {
            setBarError("A record is in a sealed edition — nothing changed.");
          } else {
            setBarError(err instanceof Error ? err.message : "Re-theme failed");
          }
        },
      },
    );
  }

  return (
    <section>
      <div className={styles.topRow}>
        <p className={styles.dek}>
          The year as it was lived — the jobs, contributions, and projects, in
          the order they happened.
        </p>
        <div className={styles.topActions}>
          {!sel.active && sorted.length > 0 && (
            <Button variant="secondary" onClick={sel.enter}>
              Select
            </Button>
          )}
          <Button variant="primary" onClick={() => setForm(true)}>
            + Add record
          </Button>
        </div>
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
              selectable={sel.active}
              selected={sel.isSelected(r.id)}
              onSelect={() => sel.toggle(r.id)}
              onEdit={sel.active || readOnly ? undefined : () => setForm(r)}
            />
          ))}
        </div>
      ))}

      {sel.active && (
        <SelectionBar
          count={sel.count}
          total={visibleIds.length}
          allSelected={sel.count === visibleIds.length && visibleIds.length > 0}
          onSelectAll={() => sel.selectAll(visibleIds)}
          onClear={sel.clear}
          onDone={sel.exit}
          onDelete={askDelete}
          themes={themes.data}
          onSetTheme={reTheme}
          sealed={readOnly}
          busy={bulkTheme.isPending || bulkDelete.isPending}
          error={barError}
        />
      )}

      {confirming && (
        <ConfirmDialog
          title="Delete records?"
          confirmLabel={`Delete ${confirming.count}`}
          onCancel={() => setConfirming(null)}
          onConfirm={() => {
            setPending(confirming);
            setConfirming(null);
          }}
        >
          <p>
            Delete <strong>{confirming.count}</strong>{" "}
            {confirming.count === 1 ? "record" : "records"} from {year}? This can't
            be undone once the countdown ends.
          </p>
          {confirming.synced > 0 && (
            <p>
              <strong>{confirming.synced}</strong> of these are GitHub-synced and
              will return on the next sync of {year}.
            </p>
          )}
        </ConfirmDialog>
      )}

      {pending && (
        <Toast
          message={`Deleting ${pending.count} ${pending.count === 1 ? "record" : "records"}…`}
          onUndo={() => setPending(null)}
          onExpire={() => commitDelete(pending)}
        />
      )}

      {result && !pending && (
        <Toast message={result} onDismiss={() => setResult(null)} />
      )}

      {form && (
        <RecordForm
          record={form === true ? undefined : form}
          onClose={() => setForm(null)}
        />
      )}
    </section>
  );
}
