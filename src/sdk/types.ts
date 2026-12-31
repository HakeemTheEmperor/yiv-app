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

// --- v1: records, attachments, editions -------------------------------------
// The entity the API calls "Record" is named JournalRecord here: a bare
// `Record` would shadow TypeScript's built-in Record<K, V> utility, which this
// app uses (e.g. Record<RecordKind, string> label maps).

export type RecordKind = "job" | "contribution" | "project";
export type RecordSource = "manual" | "github";

/** Kind-specific extras, echoed through as-is (job/contribution/project). */
export type RecordDetails = { [key: string]: unknown };

export interface Attachment {
  id: string;
  recordId: string;
  /** Relative API path ("/api/attachments/{id}"). Use yiv.attachments.url(id)
   *  for an absolute src that works when the API is on another origin. */
  url: string;
  contentType: string;
  byteSize: number;
  width: number | null;
  height: number | null;
  sortOrder: number;
}

export interface JournalRecord {
  id: string;
  kind: RecordKind;
  title: string;
  description: string;
  theme: ThemeLite | null;
  url: string | null;
  occurredOn: string; // YYYY-MM-DD
  endedOn: string | null;
  source: RecordSource;
  roadmapItemId: string | null;
  details: RecordDetails;
  attachments: Attachment[];
  createdAt: string;
  updatedAt: string;
}

export type EditionState = "live" | "grace" | "sealed";

export interface Edition {
  year: number;
  state: EditionState;
  current: boolean;
}

export interface EditionsResponse {
  editions: Edition[];
  window: { min: number; max: number };
}

// --- v1 request inputs ------------------------------------------------------

export interface RecordFilters {
  year?: number;
  kind?: RecordKind;
  themeId?: number;
}

export interface CreateRecordInput {
  kind: RecordKind;
  title: string;
  description?: string;
  themeId?: number;
  url?: string;
  occurredOn: string; // YYYY-MM-DD
  endedOn?: string;
  roadmapItemId?: string;
  details?: RecordDetails;
}

export interface UpdateRecordInput {
  title?: string;
  description?: string;
  themeId?: number;
  url?: string;
  endedOn?: string;
  details?: RecordDetails;
}

/** Bytes uploaded / total, for an upload progress callback. */
export interface UploadProgress {
  loaded: number;
  total: number;
}

// --- v1.5: GitHub sync ------------------------------------------------------

export type GitHubConnectionStatus = "disconnected" | "connected" | "needs_reconnect";

/** The user's GitHub sync connection (docs/github-sync.md). */
export interface GitHubConnection {
  connected: boolean;
  scopes: string;
  githubLogin: string;
  lastSyncedAt: string | null;
  status: GitHubConnectionStatus;
}

/** What one sync run changed. */
export interface SyncResult {
  added: number;
  updated: number;
  skipped: number;
}

// --- v1.6: bulk operations --------------------------------------------------

/** One row a bulk delete did not touch, and why (currently "sealed"). */
export interface BulkSkip {
  id: string;
  reason: string;
}

/** The outcome of a bulk op: rows acted on, plus rows skipped (delete only). */
export interface BulkResult {
  done: number;
  skipped: BulkSkip[];
}

/** "Select all matching" filter for a bulk item delete (any subset). */
export interface ItemBulkFilter {
  quarter?: number;
  themeId?: number;
  status?: Status;
}

/** A bulk item selection: ids XOR filter, scoped to the viewed year. */
export interface ItemBulkSelection {
  ids?: string[];
  filter?: ItemBulkFilter;
  year?: number;
}

/** "Select all matching" filter for a bulk record delete (any subset). */
export interface RecordBulkFilter {
  kind?: RecordKind;
  themeId?: number;
  source?: RecordSource;
}

/** A bulk record selection: ids XOR filter, scoped to the viewed year. */
export interface RecordBulkSelection {
  ids?: string[];
  filter?: RecordBulkFilter;
  year?: number;
}

// --- v2: the wrapped --------------------------------------------------------
// The year-end reveal, computed on read by GET /api/wrapped (decisions/0021;
// docs/wrapped-spec.md). The server decides every scene's `visible` flag and the
// content state; the client holds no threshold logic. Scenes are discriminated
// by `id`, so `data` narrows once the id is known.

export type WrappedContentState = "future" | "nothing" | "quieter" | "full";

export interface WrappedCoverScene {
  id: "cover";
  visible: boolean;
  data: { year: number; label: string };
}
export interface WrappedHeadlineScene {
  id: "headline";
  visible: boolean;
  data: { moments: number };
}
export interface WrappedThemeShare {
  slug: string;
  name: string;
  pct: number;
}
export interface WrappedThemesScene {
  id: "themes";
  visible: boolean;
  data: { top: WrappedThemeShare[] };
}
export interface WrappedPlanScene {
  id: "plan";
  visible: boolean;
  data: {
    planned: number;
    done: number;
    completion: number;
    slipped: number;
    pulledIn: number;
    netDrift: number;
    dropped: number;
  };
}
export interface WrappedOssScene {
  id: "oss";
  visible: boolean;
  data: { prs: number; repos: number; topRepo: string };
}
export interface WrappedBuiltScene {
  id: "built";
  visible: boolean;
  data: { projects: number; roles: number; chips: string[] };
}
export interface WrappedRhythmScene {
  id: "rhythm";
  visible: boolean;
  data: { months: number[]; loudest: string; quarter: number };
}
export interface WrappedCardScene {
  id: "card";
  visible: boolean;
  data: { done: number; prs: number; projects: number; moments: number; topTheme: string };
}

/** One wrapped scene, discriminated by `id`. */
export type WrappedScene =
  | WrappedCoverScene
  | WrappedHeadlineScene
  | WrappedThemesScene
  | WrappedPlanScene
  | WrappedOssScene
  | WrappedBuiltScene
  | WrappedRhythmScene
  | WrappedCardScene;

/** The wrapped payload: meta + the ordered scenes (or a message for the
 *  future / nothing states, where no scenes come down). */
export interface WrappedPayload {
  year: number;
  editionState: EditionState;
  contentState: WrappedContentState;
  scenes?: WrappedScene[];
  message?: string;
}
