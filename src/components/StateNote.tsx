import type { ReactNode } from "react";
import styles from "./StateNote.module.css";

export type StateKind = "loading" | "error" | "empty";

// A full-width state message in the interface's own editorial voice, used in
// place of raw gaps while data loads, after it fails, or when there's nothing
// yet. Loading sets aria-busy; error is a polite live region. An optional
// action (e.g. "Try again") can invite the next step.
export function StateNote({
  kind,
  title,
  children,
  action,
}: {
  kind: StateKind;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      className={`${styles.note} ${styles[kind]}`}
      role={kind === "error" ? "alert" : "status"}
      aria-busy={kind === "loading" ? true : undefined}
    >
      <p className={styles.title}>{title}</p>
      {children && <p className={styles.body}>{children}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
