import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";
import styles from "./Field.module.css";

type ControlAttrs = InputHTMLAttributes<HTMLInputElement> &
  TextareaHTMLAttributes<HTMLTextAreaElement>;

interface FieldProps extends ControlAttrs {
  label: string;
  help?: string;
  /** Boxed variant (bordered) instead of the default underline. */
  boxed?: boolean;
  /** Render a textarea instead of an input. */
  multiline?: boolean;
}

/**
 * Field pairs a label with a text control — an underline input by default, or a
 * boxed input / textarea. Everything else passes through to the control.
 */
export function Field({ label, help, boxed, multiline, className, ...rest }: FieldProps) {
  const controlClass = `${styles.input} ${boxed ? styles.boxed : ""} ${className ?? ""}`;
  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      {multiline ? (
        <textarea className={`${controlClass} ${styles.textarea}`} {...rest} />
      ) : (
        <input className={controlClass} {...rest} />
      )}
      {help && <span className={styles.help}>{help}</span>}
    </label>
  );
}
