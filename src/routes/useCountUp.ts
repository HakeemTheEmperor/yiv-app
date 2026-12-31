// The wrapped's count-up (v2, p-903): animate an integer from 0 up to `target`
// with an ease-out curve via requestAnimationFrame. Under reduced motion it
// returns the end-state immediately (no animation, no state writes). Scene
// components call this on mount — and because the shell mounts only the active
// scene, mounting is the "active-scene signal" that starts the count.

import { useEffect, useRef, useState } from "react";

interface CountUpOptions {
  /** Return the target straight away, no animation. */
  reduced?: boolean;
  /** Animation length in ms. */
  durationMs?: number;
  /** Hold before the count starts (for staggering against reveals). */
  delayMs?: number;
}

export function useCountUp(target: number, opts: CountUpOptions = {}): number {
  const { reduced = false, durationMs = 900, delayMs = 0 } = opts;
  // Starts at 0 and climbs. All writes happen inside the rAF/timer callbacks,
  // never synchronously in the effect, so there are no cascading renders.
  const [value, setValue] = useState(0);
  const rafRef = useRef(0);
  const timerRef = useRef(0);

  useEffect(() => {
    if (reduced) return; // the end-state is returned directly below
    let start = 0;
    const tick = (ts: number) => {
      if (!start) start = ts;
      const t = Math.min(1, (ts - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      setValue(Math.round(eased * target));
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    timerRef.current = window.setTimeout(() => {
      rafRef.current = requestAnimationFrame(tick);
    }, delayMs);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.clearTimeout(timerRef.current);
    };
  }, [target, reduced, durationMs, delayMs]);

  return reduced ? target : value;
}
