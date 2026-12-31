import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { yiv } from "../sdk";
import { useEdition } from "../app/edition";
import { SelectionProvider } from "../app/selection";
import { EditionPicker } from "./EditionPicker";
import { Wrapped } from "./Wrapped";
import { YivWordmark } from "../components";
import { applyTheme, initialTheme, type Theme } from "../styles/theme";
import styles from "./AppShell.module.css";

// The two-surface shell (decisions/0012). Both the roadmap and the journal
// live inside it; navigation is breakpoint-specific — a masthead on desktop, a
// sticky strip + paper bottom bar + scrolling nameplate on mobile — but the
// selected edition (the year) and the section are shared across both.
const sections = [
  { to: "/", label: "Roadmap", end: true },
  { to: "/journal", label: "Journal", end: false },
];

export default function AppShell() {
  const { year } = useEdition();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>(initialTheme);

  // The big mobile nameplate scrolls away; once it's gone the strip's compact
  // year takes over. A sentinel at the hero's foot drives the swap.
  const [heroGone, setHeroGone] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setHeroGone(!entry.isIntersecting),
      { rootMargin: "-1px 0px 0px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  function toggleTheme() {
    const next: Theme = theme === "light" ? "dark" : "light";
    applyTheme(next);
    setTheme(next);
  }

  async function logout() {
    await yiv.auth.logout();
    window.location.assign("/login");
  }

  const utility = (
    <div className={styles.utility}>
      <button type="button" className={styles.link} onClick={() => setWrappedOpen(true)}>
        Wrapped
      </button>
      <button type="button" className={styles.link} onClick={toggleTheme}>
        {theme === "light" ? "Dark" : "Light"}
      </button>
      <button type="button" className={styles.link} onClick={logout}>
        Sign out
      </button>
    </div>
  );

  return (
    <div className={styles.shell}>
      {/* Desktop: masthead — brand, sections (oxblood underline on the open
          one), the year as the edition with carets, no sidebar. */}
      <header className={styles.masthead}>
        <div className={styles.mastTop}>
          <YivWordmark cap={22} className={styles.brand} />
          <nav className={styles.sections} aria-label="Sections">
            {sections.map((s) => (
              <NavLink
                key={s.to}
                to={s.to}
                end={s.end}
                className={({ isActive }) =>
                  `${styles.section} ${isActive ? styles.sectionActive : ""}`
                }
              >
                {s.label}
              </NavLink>
            ))}
          </nav>
          {utility}
        </div>
        <YearSwitcher onOpenPicker={() => setPickerOpen(true)} />
      </header>

      {/* Mobile: a slim sticky strip; its compact year appears once the hero
          nameplate has scrolled away. */}
      <div className={styles.strip}>
        <YivWordmark cap={18} className={styles.brand} />
        <div className={styles.stripRight}>
          <button
            type="button"
            className={`${styles.stripYear} ${heroGone ? styles.stripYearShown : ""}`}
            onClick={() => setPickerOpen(true)}
          >
            {year}
          </button>
          <button type="button" className={styles.stripWrapped} onClick={() => setWrappedOpen(true)}>
            Wrapped
          </button>
        </div>
      </div>

      <main className={styles.page}>
        <div className={styles.measure}>
          {/* Mobile nameplate hero — the big year, then a sentinel. */}
          <div className={styles.hero}>
            <YearSwitcher onOpenPicker={() => setPickerOpen(true)} />
          </div>
          <div ref={sentinel} aria-hidden="true" className={styles.sentinel} />

          <SelectionProvider>
            <Outlet />
          </SelectionProvider>
        </div>
      </main>

      {/* Mobile: the paper bottom bar — flush, hairline rule, labels only, the
          open section marked by an oxblood correction mark. */}
      <nav className={styles.bottomBar} aria-label="Sections">
        {sections.map((s) => (
          <NavLink
            key={s.to}
            to={s.to}
            end={s.end}
            className={({ isActive }) =>
              `${styles.tab} ${isActive ? styles.tabActive : ""}`
            }
          >
            {s.label}
          </NavLink>
        ))}
      </nav>

      {pickerOpen && <EditionPicker onClose={() => setPickerOpen(false)} />}
      {wrappedOpen && <Wrapped year={year} onClose={() => setWrappedOpen(false)} />}
    </div>
  );
}

// The year as the edition: large Fraunces numerals with ‹ › carets that step
// across the editions that exist, and a state chip. Tapping the year opens the
// picker. Used in the desktop masthead and the mobile nameplate hero.
function YearSwitcher({ onOpenPicker }: { onOpenPicker: () => void }) {
  const { year, setYear, editions, state } = useEdition();

  const years = editions.map((e) => e.year).sort((a, b) => a - b);
  const prev = [...years].reverse().find((y) => y < year) ?? null;
  const next = years.find((y) => y > year) ?? null;

  return (
    <div className={styles.switcher}>
      <button
        type="button"
        className={styles.caret}
        onClick={() => prev != null && setYear(prev)}
        disabled={prev == null}
        aria-label={prev != null ? `Go to ${prev}` : "No earlier edition"}
      >
        ‹
      </button>
      <button
        type="button"
        className={styles.year}
        onClick={onOpenPicker}
        aria-haspopup="dialog"
        aria-label={`Edition ${year}${state ? `, ${state}` : ""} — choose edition`}
      >
        {year}
        {state && <span className={`${styles.chip} ${styles[`chip_${state}`]}`}>{state}</span>}
      </button>
      <button
        type="button"
        className={styles.caret}
        onClick={() => next != null && setYear(next)}
        disabled={next == null}
        aria-label={next != null ? `Go to ${next}` : "No later edition"}
      >
        ›
      </button>
    </div>
  );
}
