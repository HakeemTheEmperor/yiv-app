import type { CSSProperties } from "react";
import styles from "./YivWordmark.module.css";

// The YIV wordmark (decisions/0022, docs/brand.md; source
// yiv-hq/design/reference/brand-mark.html). "YIV" in Fraunces inside four
// oxblood crop-mark corners — "the year, framed / in view". Token-driven: the
// corners track --accent and the letters --ink, so both read in light and dark.
// A single `cap` (the YIV font-size, px) scales the arm length and padding box.
export interface YivWordmarkProps {
  /** The YIV cap height in px — everything else scales from it. */
  cap?: number;
  /** Render the "YEAR IN VIEW" sublabel beneath (standalone / wrapped lockups). */
  sublabel?: boolean;
  /** Paper-on-dark: letters and corners flip to paper. */
  reversed?: boolean;
  /** One-colour stamp: corners drop to ink instead of oxblood. */
  mono?: boolean;
  className?: string;
}

export function YivWordmark({
  cap = 40,
  sublabel = false,
  reversed = false,
  mono = false,
  className,
}: YivWordmarkProps) {
  const cls = [
    styles.wordmark,
    reversed ? styles.reversed : "",
    mono ? styles.mono : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={styles.lockup}>
      <span className={cls} style={{ "--cap": `${cap}px` } as CSSProperties}>
        <b>YIV</b>
        <i />
        <i />
        <i />
        <i />
      </span>
      {sublabel && <span className={styles.sublabel}>YEAR IN VIEW</span>}
    </span>
  );
}
