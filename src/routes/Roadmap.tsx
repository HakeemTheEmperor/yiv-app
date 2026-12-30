import { useState } from "react";
import { EntryRow, SectionHeader, StatusMarker, statusWords } from "../components";
import { useMe, useRoadmap } from "../api/hooks";
import { yiv, type Item, type Quarter, type Status, type Update } from "../sdk";
import { applyTheme, initialTheme, type Theme } from "../styles/theme";
import styles from "./Roadmap.module.css";

const legendOrder: Status[] = ["planned", "in_progress", "done", "dropped"];

// The editorial roadmap spread, read-only (p-203): masthead, status legend, and
// a section per quarter of EntryRows — all from /api/roadmap. Interactions
// (add/edit/move/notes/reorder) arrive in p-204.
export default function Roadmap() {
  const me = useMe();
  const roadmap = useRoadmap();

  return (
    <div className={styles.page}>
      <div className={styles.measure}>
        <Masthead
          year={roadmap.data?.year}
          login={me.data?.githubLogin}
        />

        {roadmap.isLoading && <p className={styles.state}>Loading the roadmap…</p>}
        {roadmap.isError && <p className={styles.state}>Could not load the roadmap.</p>}

        {roadmap.data?.quarters.map((q) => (
          <QuarterSection key={q.n} quarter={q} />
        ))}
      </div>
    </div>
  );
}

function Masthead({ year, login }: { year?: number; login?: string }) {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  function toggleTheme() {
    const next: Theme = theme === "light" ? "dark" : "light";
    applyTheme(next);
    setTheme(next);
  }

  async function logout() {
    await yiv.auth.logout();
    window.location.assign("/login");
  }

  return (
    <header>
      <div className={styles.mastTop}>
        <span className={styles.wordmark}>YIV</span>
        <div className={styles.mastRight}>
          <span className={styles.mastTag}>A year in view</span>
          {login && <span className={styles.who}>· {login}</span>}
          <button type="button" className={styles.link} onClick={toggleTheme}>
            {theme === "light" ? "Dark" : "Light"}
          </button>
          <button type="button" className={styles.link} onClick={logout}>
            Sign out
          </button>
        </div>
      </div>

      <h1 className={styles.year}>{year ?? "—"}</h1>
      <p className={styles.dek}>The year, as it happens — planned, revised, and kept honest.</p>

      <div className={styles.legend}>
        {legendOrder.map((s) => (
          <span key={s} className={styles.legendItem}>
            <StatusMarker status={s} />
            {statusWords[s]}
          </span>
        ))}
      </div>
    </header>
  );
}

function QuarterSection({ quarter }: { quarter: Quarter }) {
  const count = `${quarter.items.length} ${quarter.items.length === 1 ? "entry" : "entries"}`;
  return (
    <section className={styles.qtr}>
      <SectionHeader label={quarter.label} months={quarter.months} count={count} />
      {quarter.items.length === 0 ? (
        <p className={styles.empty}>Nothing planned yet.</p>
      ) : (
        quarter.items.map((item) => <ItemEntry key={item.id} item={item} />)
      )}
    </section>
  );
}

function ItemEntry({ item }: { item: Item }) {
  const slipped = item.slipDelta !== 0;
  const note = latestNote(item.updates);

  return (
    <EntryRow
      title={item.title}
      theme={item.theme.name}
      status={item.status}
      description={item.description || undefined}
      statusLabel={slipped ? `Moved to Q${item.targetQuarter}` : undefined}
      slip={
        slipped
          ? {
              from: `Q${item.originalQuarter}`,
              to: `Q${item.targetQuarter}`,
              pulledIn: item.slipDelta < 0,
            }
          : undefined
      }
      note={note ? { date: formatNoteDate(note.createdAt), text: note.body } : undefined}
    />
  );
}

/** The most recent user note (newest last), shown as marginalia. */
function latestNote(updates: Update[]): Update | undefined {
  for (let i = updates.length - 1; i >= 0; i--) {
    if (updates[i].kind === "note") return updates[i];
  }
  return undefined;
}

const noteDateFmt = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

function formatNoteDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : noteDateFmt.format(d);
}
