import { useState } from "react";
import styles from "./App.module.css";
import { applyTheme, initialTheme, type Theme } from "./styles/theme";

// The scaffold's base shell: an editorial masthead on warm paper, wearing the
// design tokens, with a light/dark toggle to prove the theme switch. The
// roadmap view replaces the body in p-203.
export default function App() {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  function toggleTheme() {
    const next: Theme = theme === "light" ? "dark" : "light";
    applyTheme(next);
    setTheme(next);
  }

  return (
    <div className={styles.page}>
      <div className={styles.measure}>
        <header>
          <div className={styles.mastTop}>
            <span className={styles.wordmark}>YIV</span>
            <button
              type="button"
              className={styles.toggle}
              onClick={toggleTheme}
              aria-label="Toggle light and dark theme"
            >
              {theme === "light" ? "Dark" : "Light"}
            </button>
          </div>
          <h1 className={`t-year ${styles.year}`}>2026</h1>
          <p className={`t-lead ${styles.dek}`}>
            A year in view — planned, revised, and kept honest.
          </p>
        </header>
      </div>
    </div>
  );
}
