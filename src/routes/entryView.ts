// Maps an API Item to the data props EntryRow expects. Shared by the read view
// and the editable rows so both render an item identically.

import type { EntryRowProps } from "../components";
import type { Item, Update } from "../sdk";

const noteDateFmt = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

/** The most recent user note (newest last), shown as marginalia. */
export function latestNote(updates: Update[]): Update | undefined {
  for (let i = updates.length - 1; i >= 0; i--) {
    if (updates[i].kind === "note") return updates[i];
  }
  return undefined;
}

function formatNoteDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : noteDateFmt.format(d);
}

/** Build the (data) EntryRow props for an item — everything but `actions`. */
export function toEntryProps(item: Item): Omit<EntryRowProps, "actions"> {
  const slipped = item.slipDelta !== 0;
  const note = latestNote(item.updates);
  return {
    title: item.title,
    theme: item.theme.name,
    status: item.status,
    description: item.description || undefined,
    statusLabel: slipped ? `Moved to Q${item.targetQuarter}` : undefined,
    slip: slipped
      ? { from: `Q${item.originalQuarter}`, to: `Q${item.targetQuarter}`, pulledIn: item.slipDelta < 0 }
      : undefined,
    note: note ? { date: formatNoteDate(note.createdAt), text: note.body } : undefined,
  };
}
