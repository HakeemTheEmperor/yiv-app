// Wire types for the YIV API, mirroring docs/api-contract.md exactly
// (camelCase, as the server sends). The SDK is the single place these live.

export type Status = "planned" | "in_progress" | "done" | "dropped";

export type UpdateKind =
  | "note"
  | "status_change"
  | "quarter_change"
  | "date_change"
  | "edit";

export interface Theme {
  id: number;
  slug: string;
  name: string;
  sortOrder: number;
}

/** Theme as embedded in an item (no sortOrder). */
export interface ThemeLite {
  id: number;
  slug: string;
  name: string;
}

export interface Update {
  id: string;
  kind: UpdateKind;
  body: string;
  fromValue: string | null;
  toValue: string | null;
  createdAt: string;
}

export interface Item {
  id: string;
  title: string;
  description: string;
  theme: ThemeLite;
  status: Status;
  targetQuarter: number;
  originalQuarter: number;
  targetDate: string | null;
  slipDelta: number;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  updates: Update[];
}

export interface Quarter {
  n: number;
  label: string;
  months: string;
  items: Item[];
}

export interface Roadmap {
  year: number;
  quarters: Quarter[];
}

export interface Me {
  id: string;
  githubLogin: string;
  name: string | null;
  avatarUrl: string | null;
}

// --- request inputs ---------------------------------------------------------

export interface CreateItemInput {
  title: string;
  description?: string;
  themeId: number;
  targetQuarter: number;
  targetDate?: string;
}

export interface UpdateItemInput {
  title?: string;
  description?: string;
  themeId?: number;
}

export interface MoveItemInput {
  targetQuarter?: number;
  /** omit to leave the date; null to clear it; a "YYYY-MM-DD" string to set it. */
  targetDate?: string | null;
}
