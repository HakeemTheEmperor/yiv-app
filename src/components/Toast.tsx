import { useEffect, useRef, useState } from "react";
import styles from "./Toast.module.css";

export interface ToastProps {
  message: string;
  /** Deferred-action mode: show a countdown + Undo; commit on expiry. */
  onUndo?: () => void;
  onExpire?: () => void;
  /** Seconds before expiry (deferred mode). Default 10. */
  seconds?: number;
  /** Auto-dismiss mode (no onExpire): a result notice that fades itself. */
  onDismiss?: () => void;
}

// A single bottom-of-screen toast. With onExpire it is the deferred-delete
// toast — a live countdown and an Undo that cancels before anything is sent;
// letting it reach zero commits. Without onExpire it is a result notice that
// dismisses itself after a few seconds.
export function Toast({ message, onUndo, onExpire, seconds = 10, onDismiss }: ToastProps) {
  const deferred = Boolean(onExpire);
  const [remaining, setRemaining] = useState(seconds);

  // Keep the latest callbacks in a ref so the timer effect runs once (and is
  // not torn down when a parent re-renders with new callback identities).
  const cbs = useRef({ onExpire, onDismiss });
  useEffect(() => {
    cbs.current = { onExpire, onDismiss };
  });

  useEffect(() => {
    if (!deferred) {
      const t = setTimeout(() => cbs.current.onDismiss?.(), 5000);
      return () => clearTimeout(t);
    }
    const deadline = Date.now() + seconds * 1000;
    const tick = setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) {
        clearInterval(tick);
        cbs.current.onExpire?.();
      }
    }, 250);
    return () => clearInterval(tick);
  }, [deferred, seconds]);

  return (
    <div className={styles.toast} role="status">
      <span className={styles.message}>{message}</span>
      {deferred ? (
        <button type="button" className={styles.action} onClick={onUndo}>
          Undo ({remaining}s)
        </button>
      ) : (
        onDismiss && (
          <button type="button" className={styles.action} onClick={onDismiss}>
            Dismiss
          </button>
        )
      )}
    </div>
  );
}
