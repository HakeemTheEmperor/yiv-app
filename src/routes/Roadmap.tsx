import { useState } from "react";
import {
  Button,
  ConfirmDialog,
  SelectionBar,
  StateNote,
  StatusMarker,
  Toast,
  statusWords,
} from "../components";
import {
  useBulkDeleteItems,
  useBulkSetItemStatus,
  useBulkSetItemTheme,
  useRoadmap,
  useThemes,
} from "../api/hooks";
import { YivError, type Status } from "../sdk";
import { useEdition } from "../app/edition";
import { useSelection } from "../app/selection";
import { SortableQuarter } from "./SortableQuarter";
import styles from "./Roadmap.module.css";

const legendOrder: Status[] = ["planned", "in_progress", "done", "dropped"];
const statusOptions = legendOrder.map((s) => ({ value: s, label: statusWords[s] }));

/** A delete deferred behind the undo toast. */
interface PendingDelete {
  ids: string[];
  count: number;
}

// The editorial roadmap spread from /api/roadmap, now a surface inside the
// shell (decisions/0012): the shell owns the brand, the year, and navigation,
// so this renders the dek, the status legend, and an editable section per
// quarter. A sealed edition (readOnly) presents the plan frozen — the server
// enforces it too (409 sealed) — while the journal stays append-only.
export default function Roadmap() {
  const { year, readOnly, calendarYear } = useEdition();
  // The current calendar year auto-provisions (the no-arg GET /api/roadmap, as
  // in v0); any other year must already exist as an edition (explicit ?year=).
  const roadmap = useRoadmap(year === calendarYear ? undefined : year);
  const themes = useThemes();

  // --- select-mode + bulk actions (v1.6) ------------------------------------
  const sel = useSelection(`roadmap:${year}`);
  const bulkDelete = useBulkDeleteItems();
  const bulkStatus = useBulkSetItemStatus();
  const bulkTheme = useBulkSetItemTheme();
  const [confirming, setConfirming] = useState<PendingDelete | null>(null);
  const [pending, setPending] = useState<PendingDelete | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [barError, setBarError] = useState<string | null>(null);

  const allIds = (roadmap.data?.quarters ?? []).flatMap((q) => q.items.map((i) => i.id));
  const selectedIds = allIds.filter((id) => sel.isSelected(id));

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

  function onBulkError(err: unknown) {
    if (err instanceof YivError && err.code === "sealed") {
      setBarError("An entry is in a sealed edition — nothing changed.");
    } else {
      setBarError(err instanceof Error ? err.message : "That didn't work.");
    }
  }

  function setStatus(status: Status) {
    setBarError(null);
    bulkStatus.mutate(
      { ids: selectedIds, status },
      {
        onSuccess: (res) => {
          setResult(`${res.done} updated`);
          sel.exit();
        },
        onError: onBulkError,
      },
    );
  }

  function reTheme(themeId: number) {
    setBarError(null);
    bulkTheme.mutate(
      { ids: selectedIds, themeId },
      {
        onSuccess: (res) => {
          setResult(`${res.done} re-themed`);
          sel.exit();
        },
        onError: onBulkError,
      },
    );
  }

  return (
    <section>
      <div className={styles.head}>
        <p className={styles.dek}>The year, as it happens — planned, revised, and kept honest.</p>
        {!sel.active && allIds.length > 0 && (
          <Button variant="secondary" onClick={sel.enter}>
            Select
          </Button>
        )}
      </div>

      <div className={styles.legend}>
        {legendOrder.map((s) => (
          <span key={s} className={styles.legendItem}>
            <StatusMarker status={s} />
            {statusWords[s]}
          </span>
        ))}
      </div>

      {readOnly && !sel.active && (
        <StateNote kind="empty" title="This edition is sealed.">
          The plan is frozen — you can still add to the journal, but the roadmap
          is read-only.
        </StateNote>
      )}

      {roadmap.isLoading && (
        <StateNote kind="loading" title="Setting the year down…">
          Reading your roadmap.
        </StateNote>
      )}

      {roadmap.isError && (
        <StateNote
          kind="error"
          title="The roadmap wouldn't load."
          action={<Button onClick={() => roadmap.refetch()}>Try again</Button>}
        >
          Something went wrong reaching the server. Check your connection and try
          again — if it keeps failing, the API may be down.
        </StateNote>
      )}

      {roadmap.data?.quarters.map((q) => (
        <SortableQuarter key={q.n} quarter={q} readOnly={readOnly} selection={sel} />
      ))}

      {sel.active && (
        <SelectionBar
          count={sel.count}
          total={allIds.length}
          allSelected={sel.count === allIds.length && allIds.length > 0}
          onSelectAll={() => sel.selectAll(allIds)}
          onClear={sel.clear}
          onDone={sel.exit}
          onDelete={() => {
            setBarError(null);
            setConfirming({ ids: selectedIds, count: selectedIds.length });
          }}
          statuses={statusOptions}
          onSetStatus={setStatus}
          themes={themes.data}
          onSetTheme={reTheme}
          sealed={readOnly}
          busy={bulkDelete.isPending || bulkStatus.isPending || bulkTheme.isPending}
          error={barError}
        />
      )}

      {confirming && (
        <ConfirmDialog
          title="Delete entries?"
          confirmLabel={`Delete ${confirming.count}`}
          onCancel={() => setConfirming(null)}
          onConfirm={() => {
            setPending(confirming);
            setConfirming(null);
          }}
        >
          <p>
            Delete <strong>{confirming.count}</strong>{" "}
            {confirming.count === 1 ? "entry" : "entries"} from the {year} roadmap?
            This can't be undone once the countdown ends.
          </p>
        </ConfirmDialog>
      )}

      {pending && (
        <Toast
          message={`Deleting ${pending.count} ${pending.count === 1 ? "entry" : "entries"}…`}
          onUndo={() => setPending(null)}
          onExpire={() => commitDelete(pending)}
        />
      )}

      {result && !pending && <Toast message={result} onDismiss={() => setResult(null)} />}
    </section>
  );
}
