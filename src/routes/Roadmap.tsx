import { Button, StateNote, StatusMarker, statusWords } from "../components";
import { useRoadmap } from "../api/hooks";
import type { Status } from "../sdk";
import { useEdition } from "../app/edition";
import { SortableQuarter } from "./SortableQuarter";
import styles from "./Roadmap.module.css";

const legendOrder: Status[] = ["planned", "in_progress", "done", "dropped"];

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

  return (
    <section>
      <p className={styles.dek}>The year, as it happens — planned, revised, and kept honest.</p>

      <div className={styles.legend}>
        {legendOrder.map((s) => (
          <span key={s} className={styles.legendItem}>
            <StatusMarker status={s} />
            {statusWords[s]}
          </span>
        ))}
      </div>

      {readOnly && (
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
        <SortableQuarter key={q.n} quarter={q} readOnly={readOnly} />
      ))}
    </section>
  );
}
