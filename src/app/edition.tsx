// The selected edition (year) is app-wide state: it scopes both surfaces —
// the roadmap and the journal — and, later, the wrapped (decisions/0012,
// 0013). The year lives here in context rather than the route so a surface
// switch never loses it. An edition's lifecycle (live | grace | sealed) is
// derived by the server and rides along on /api/editions; a sealed edition is
// read-only, which `readOnly` exposes so surfaces can hide their write
// affordances (the server also enforces it with 409 sealed).

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useEditions } from "../api/hooks";
import type { Edition, EditionState } from "../sdk";

interface EditionContextValue {
  /** The year both surfaces are showing. */
  year: number;
  /** Switch to a year that already has an edition. */
  setYear: (year: number) => void;
  /** Every edition that exists, ascending by year. */
  editions: Edition[];
  /** The creatable range [min, max] from the server, or null before load. */
  window: { min: number; max: number } | null;
  /** The year the server marks `current` (this calendar year's edition). */
  currentYear: number | null;
  /** This calendar year, captured once — the year that auto-provisions. */
  calendarYear: number;
  /** The selected year's lifecycle, or null when no edition exists for it. */
  state: EditionState | null;
  /** A sealed edition is read-only: surfaces hide create/edit affordances. */
  readOnly: boolean;
  isLoading: boolean;
}

const EditionContext = createContext<EditionContextValue | null>(null);

export function EditionProvider({ children }: { children: ReactNode }) {
  const { data, isLoading } = useEditions();

  // Start on this calendar year and snap to the current edition once
  // /api/editions lands, unless the user has already chosen a year themselves.
  const [calendarYear] = useState(() => new Date().getFullYear());
  const [picked, setPicked] = useState<number>(calendarYear);
  const userChose = useRef(false);

  useEffect(() => {
    if (userChose.current || !data) return;
    const current = data.editions.find((e) => e.current)?.year;
    const fallback = data.editions.length
      ? Math.max(...data.editions.map((e) => e.year))
      : calendarYear;
    setPicked(current ?? fallback);
  }, [data, calendarYear]);

  const value = useMemo<EditionContextValue>(() => {
    const editions = data?.editions ?? [];
    const year = picked;
    const edition = editions.find((e) => e.year === year) ?? null;
    return {
      year,
      setYear: (y: number) => {
        userChose.current = true;
        setPicked(y);
      },
      editions,
      window: data?.window ?? null,
      currentYear: editions.find((e) => e.current)?.year ?? null,
      calendarYear,
      state: edition?.state ?? null,
      readOnly: edition?.state === "sealed",
      isLoading,
    };
  }, [data, picked, calendarYear, isLoading]);

  return <EditionContext.Provider value={value}>{children}</EditionContext.Provider>;
}

/** Read the selected edition. Throws if used outside the provider. */
export function useEdition(): EditionContextValue {
  const ctx = useContext(EditionContext);
  if (!ctx) throw new Error("useEdition must be used within an EditionProvider");
  return ctx;
}
