import type { ReactNode } from "react";
import styles from "./Tag.module.css";

/** Tag is a quiet theme label; the `secondary` variant uses the slate colour. */
export function Tag({
  children,
  variant = "default",
}: {
  children: ReactNode;
  variant?: "default" | "secondary";
}) {
  return (
    <span className={`${styles.tag} ${variant === "secondary" ? styles.secondary : ""}`}>
      {children}
    </span>
  );
}
