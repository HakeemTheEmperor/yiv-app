import type { Status } from "../sdk";
import styles from "./StatusMarker.module.css";

const ringClass: Record<Status, string> = {
  planned: styles.planned,
  in_progress: styles.inProgress,
  done: styles.done,
  dropped: styles.dropped,
};

const statusWords: Record<Status, string> = {
  planned: "Planned",
  in_progress: "In progress",
  done: "Done",
  dropped: "Dropped",
};

/**
 * StatusMarker is the ring that encodes status by **shape**, never colour alone
 * (open → part-filled → filled; dropped is a muted outline). Pair it with a
 * status word for a second, non-visual cue.
 */
export function StatusMarker({ status }: { status: Status }) {
  return (
    <span
      className={`${styles.ring} ${ringClass[status]}`}
      role="img"
      aria-label={statusWords[status]}
    />
  );
}

/**
 * CorrectionMark is YIV's signature: when an item slips, its old target is
 * struck and the new one shown in oxblood (a quieter slate for a pull-in).
 */
export function CorrectionMark({
  from,
  to,
  pulledIn = false,
}: {
  from: string;
  to: string;
  pulledIn?: boolean;
}) {
  return (
    <span className={`${styles.slip} ${pulledIn ? styles.slipPulled : ""}`}>
      <span className={styles.slipOld}>{from}</span>
      <span className={styles.slipCaret} aria-hidden="true">{"‸"}</span>
      <span className={styles.slipNew}>{to}</span>
    </span>
  );
}

export { statusWords };
