// Multi-select state for the bulk operations (v1.6, decisions/0020). A single
// provider holds one selection at a time, tagged with a "scope" string that a
// surface builds from its own identity and the viewed year
// (e.g. "journal:2026", "roadmap:2026"). Reading the selection for a scope that
// is not the active one yields an empty, inactive selection — so switching
// surface or edition clears the selection without any extra bookkeeping.

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

interface SelectionInternal {
  scope: string | null;
  ids: string[];
}

interface SelectionContextValue {
  state: SelectionInternal;
  set: (next: SelectionInternal) => void;
}

const SelectionContext = createContext<SelectionContextValue | null>(null);

export function SelectionProvider({ children }: { children: ReactNode }) {
  const [state, set] = useState<SelectionInternal>({ scope: null, ids: [] });
  const value = useMemo(() => ({ state, set }), [state]);
  return <SelectionContext.Provider value={value}>{children}</SelectionContext.Provider>;
}

/** The selection API for one scope. */
export interface Selection {
  /** Whether select-mode is on for this scope. */
  active: boolean;
  selected: Set<string>;
  count: number;
  /** Turn select-mode on for this scope (empties any other scope's selection). */
  enter: () => void;
  /** Turn select-mode off. */
  exit: () => void;
  toggle: (id: string) => void;
  selectAll: (ids: string[]) => void;
  clear: () => void;
  isSelected: (id: string) => boolean;
}

export function useSelection(scope: string): Selection {
  const ctx = useContext(SelectionContext);
  if (!ctx) throw new Error("useSelection must be used within a SelectionProvider");
  const { state, set } = ctx;

  // When this scope first comes into view — a surface mount, or the viewed year
  // changing — drop any selection carried over from another surface/edition, so
  // switching away and back never restores a stale selection (decisions/0020).
  useEffect(() => {
    set({ scope: null, ids: [] });
  }, [scope, set]);

  const active = state.scope === scope;
  const ids = active ? state.ids : [];
  const selected = new Set(ids);

  return {
    active,
    selected,
    count: ids.length,
    enter: () => set({ scope, ids: [] }),
    exit: () => set({ scope: null, ids: [] }),
    toggle: (id) => {
      const cur = state.scope === scope ? state.ids : [];
      set({ scope, ids: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] });
    },
    selectAll: (all) => set({ scope, ids: all }),
    clear: () => set({ scope, ids: [] }),
    isSelected: (id) => active && selected.has(id),
  };
}
