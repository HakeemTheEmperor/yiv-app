import { useState } from "react";
import { useMe, useRoadmap } from "../api/hooks";
import { yiv } from "../sdk";
import { applyTheme, initialTheme, type Theme } from "../styles/theme";
import styles from "./RoadmapRoute.module.css";

// The authenticated landing. This step (p-201) proves the data path end to end:
// the user is loaded and the roadmap fetched through the hooks. The full
// editorial spread — quarters, entries, marginalia, correction marks — is built
// in p-203; here each quarter shows its entry count and titles.
export default function RoadmapRoute() {
  const me = useMe();
  const roadmap = useRoadmap();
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
    <div className={styles.page}>
      <div className={styles.measure}>
        <header>
          <div className={styles.mastTop}>
            <span className={styles.wordmark}>YIV</span>
            <div className={styles.actions}>
              {me.data && <span className={styles.who}>{me.data.githubLogin}</span>}
              <button type="button" className={styles.action} onClick={toggleTheme}>
                {theme === "light" ? "Dark" : "Light"}
              </button>
              <button type="button" className={styles.action} onClick={logout}>
                Sign out
              </button>
            </div>
          </div>
          <h1 className={`t-year ${styles.year}`}>{roadmap.data?.year ?? "—"}</h1>
          <p className={`t-lead ${styles.dek}`}>
            A year in view — planned, revised, and kept honest.
          </p>
        </header>

        {roadmap.isLoading && <p className={styles.note}>Loading the roadmap…</p>}
        {roadmap.isError && <p className={styles.note}>Could not load the roadmap.</p>}

        {roadmap.data?.quarters.map((q) => (
          <section key={q.n} className={styles.quarter}>
            <div className={styles.quarterHead}>
              <span className="t-numeral">{q.label}</span>
              <span className={`meta ${styles.months}`}>{q.months}</span>
              <span className={`meta ${styles.count}`}>
                {q.items.length} {q.items.length === 1 ? "entry" : "entries"}
              </span>
            </div>
            {q.items.length === 0 ? (
              <p className={styles.empty}>Nothing planned yet.</p>
            ) : (
              <ul className={styles.list}>
                {q.items.map((item) => (
                  <li key={item.id} className="body">
                    {item.title}
                    {item.slipDelta !== 0 && <span className={styles.slip}> (moved)</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
