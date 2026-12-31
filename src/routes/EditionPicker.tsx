import { useEffect } from "react";
import { Button, StateNote } from "../components";
import { useCreateEdition } from "../api/hooks";
import { useEdition } from "../app/edition";
import type { EditionState } from "../sdk";
import styles from "./EditionPicker.module.css";

// The edition picker (decisions/0012, 0013): a modal over the full creatable
// window. Years with an edition can be switched to (sealed ones are marked and
// open read-only); years without one can be started (next year and beyond) or
// backfilled (earlier years), all inside the server's window.
const stateWords: Record<EditionState, string> = {
  live: "Live",
  grace: "Grace period",
  sealed: "Sealed",
};

export function EditionPicker({ onClose }: { onClose: () => void }) {
  const { year, setYear, editions, window: win, currentYear } = useEdition();
  const create = useCreateEdition();

  // Close on Escape, like a dialog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  function switchTo(y: number) {
    setYear(y);
    onClose();
  }

  function startOrBackfill(y: number) {
    create.mutate(y, {
      onSuccess: () => {
        setYear(y);
        onClose();
      },
    });
  }

  // Window descending, so the newest edition (and "start next year") sits on top.
  const years: number[] = [];
  if (win) for (let y = win.max; y >= win.min; y--) years.push(y);
  const byYear = new Map(editions.map((e) => [e.year, e]));

  return (
    <div className={styles.backdrop} role="presentation" onClick={onClose}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label="Choose an edition"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.head}>
          <h2 className={styles.title}>Editions</h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {!win ? (
          <StateNote kind="loading" title="Finding your editions…" />
        ) : (
          <ul className={styles.list}>
            {years.map((y) => {
              const ed = byYear.get(y);
              const isCurrent = y === currentYear;
              const isViewing = y === year;
              return (
                <li key={y} className={styles.row}>
                  <div className={styles.rowMain}>
                    <span className={styles.rowYear}>{y}</span>
                    {ed ? (
                      <span className={`${styles.rowState} ${styles[`state_${ed.state}`]}`}>
                        {stateWords[ed.state]}
                        {isCurrent ? " · this year" : ""}
                      </span>
                    ) : (
                      <span className={styles.rowState}>No edition yet</span>
                    )}
                  </div>

                  {ed ? (
                    isViewing ? (
                      <span className={styles.viewing}>Viewing</span>
                    ) : (
                      <Button variant="secondary" onClick={() => switchTo(y)}>
                        {ed.state === "sealed" ? "View (read-only)" : "Switch"}
                      </Button>
                    )
                  ) : (
                    <Button
                      variant="ghost"
                      disabled={create.isPending}
                      onClick={() => startOrBackfill(y)}
                    >
                      {currentYear != null && y > currentYear ? `Start ${y}` : `Add ${y}`}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {create.isError && (
          <p className={styles.error} role="alert">
            {(create.error as Error).message}
          </p>
        )}
      </div>
    </div>
  );
}
