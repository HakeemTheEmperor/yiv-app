import styles from "./SectionHeader.module.css";

/**
 * SectionHeader is the quarter band: a big Fraunces numeral, the quarter's
 * months, and an optional entry count, over a heavy rule.
 */
export function SectionHeader({
  label,
  months,
  count,
}: {
  label: string;
  months: string;
  count?: string;
}) {
  return (
    <div className={styles.head}>
      <span className={styles.num}>{label}</span>
      <span className={styles.months}>{months}</span>
      {count && <span className={styles.count}>{count}</span>}
    </div>
  );
}
