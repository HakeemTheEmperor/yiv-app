import { useState } from "react";
import { StatusMarker, statusWords } from "../components";
import { useMe, useRoadmap } from "../api/hooks";
import { yiv, type Status } from "../sdk";
import { applyTheme, initialTheme, type Theme } from "../styles/theme";
import { SortableQuarter } from "./SortableQuarter";
import styles from "./Roadmap.module.css";

const legendOrder: Status[] = ["planned", "in_progress", "done", "dropped"];

// The editorial roadmap spread from /api/roadmap: masthead, status legend, and
// an editable section per quarter (add / edit / move / status / notes /
// drag-reorder — p-204). The entry mapping lives in entryView + SortableQuarter.
export default function Roadmap() {
  const me = useMe();
  const roadmap = useRoadmap();

  return (
    <div className={styles.page}>
      <div className={styles.measure}>
        <Masthead year={roadmap.data?.year} login={me.data?.githubLogin} />

        {roadmap.isLoading && <p className={styles.state}>Loading the roadmap…</p>}
        {roadmap.isError && <p className={styles.state}>Could not load the roadmap.</p>}

        {roadmap.data?.quarters.map((q) => (
          <SortableQuarter key={q.n} quarter={q} />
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
