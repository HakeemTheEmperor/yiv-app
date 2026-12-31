// The `yiv` client SDK: the single source of HTTP truth (decisions/0007). It
// owns the base URL, credentialed fetch, typed models, and error parsing —
// unwrapping the { error } envelope into a thrown YivError. Components never
// call fetch; TanStack Query hooks (src/api) call these functions.
//
// Base URL: empty by default, so requests are same-origin and the Vite dev
// proxy forwards /api and /auth to the Go server. In prod set VITE_API_URL to
// the API origin (the Cloudflare Pages build var —
// https://api-yiv.toluwalase.me, decisions/0023); fetches stay credentialed so
// the first-party session cookie rides the SPA→API request.

import type {
  Attachment,
  BulkResult,
  CreateItemInput,
  CreateRecordInput,
  Edition,
  EditionsResponse,
  GitHubConnection,
  Item,
  ItemBulkSelection,
  JournalRecord,
  Me,
  MoveItemInput,
  Roadmap,
  RecordBulkSelection,
  RecordFilters,
  Status,
  SyncResult,
  Theme,
  Update,
  UpdateItemInput,
  UpdateRecordInput,
  UploadProgress,
  WrappedPayload,
} from "./types";

export * from "./types";

const API_BASE = import.meta.env.VITE_API_URL ?? "";

/** An error carrying the API envelope's code and the HTTP status. */
export class YivError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "YivError";
    this.status = status;
    this.code = code;
  }
}

type Method = "GET" | "POST" | "PATCH" | "DELETE";

/** request performs one credentialed call and unwraps the response or error. */
async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: "include",
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  const data = text ? JSON.parse(text) : undefined;

  if (!res.ok) {
    const code = data?.error?.code ?? "internal";
    const message = data?.error?.message ?? res.statusText;
    throw new YivError(res.status, code, message);
  }
  return data as T;
}

/**
 * upload sends one file as multipart/form-data (no JSON content-type) and
 * reports progress. It uses XMLHttpRequest because fetch exposes no upload
 * progress events; errors still unwrap to a YivError, like request().
 */
function upload<T>(path: string, file: File, onProgress?: (p: UploadProgress) => void): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const form = new FormData();
    form.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE}${path}`);
    xhr.withCredentials = true;

    if (onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress({ loaded: e.loaded, total: e.total });
      };
    }
    xhr.onload = () => {
      const text = xhr.responseText;
      const data = text ? JSON.parse(text) : undefined;
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data as T);
        return;
      }
      reject(new YivError(xhr.status, data?.error?.code ?? "internal", data?.error?.message ?? xhr.statusText));
    };
    xhr.onerror = () => reject(new YivError(0, "network", "network error during upload"));
    xhr.send(form);
  });
}

/** buildQuery turns defined filters into a "?a=b&c=d" string (or ""). */
function buildQuery(params: Record<string, string | number | undefined>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}

export const yiv = {
  auth: {
    /** Browser redirect to GitHub (the one non-fetch call — decisions/0007). */
    login(): void {
      window.location.href = `${API_BASE}/auth/github/login`;
    },
    me: () => request<Me>("GET", "/api/me"),
    logout: () => request<void>("POST", "/auth/logout"),
  },

  themes: {
    list: () => request<{ themes: Theme[] }>("GET", "/api/themes").then((r) => r.themes),
  },

  roadmap: {
    get: (year?: number) =>
      request<Roadmap>("GET", year ? `/api/roadmap?year=${year}` : "/api/roadmap"),
  },

  items: {
    create: (input: CreateItemInput, year?: number) =>
      request<Item>("POST", "/api/items", year !== undefined ? { ...input, year } : input),
    update: (id: string, input: UpdateItemInput) =>
      request<Item>("PATCH", `/api/items/${id}`, input),
    move: (id: string, input: MoveItemInput) =>
      request<Item>("POST", `/api/items/${id}/move`, input),
    setStatus: (id: string, status: Status) =>
      request<Item>("POST", `/api/items/${id}/status`, { status }),
    addNote: (id: string, body: string) =>
      request<Update>("POST", `/api/items/${id}/notes`, { body }),
    updates: (id: string) =>
      request<{ updates: Update[] }>("GET", `/api/items/${id}/updates`).then((r) => r.updates),
    reorder: (quarter: number, orderedIds: string[], year?: number) =>
      request<{ ok: boolean }>("POST", `/api/quarters/${quarter}/reorder`, { orderedIds, year }),
    remove: (id: string) => request<void>("DELETE", `/api/items/${id}`),
    // Bulk (v1.6): delete is partial-success; status/theme are all-or-nothing.
    bulkDelete: (sel: ItemBulkSelection) =>
      request<BulkResult>("POST", "/api/items/bulk-delete", sel),
    bulkSetStatus: (ids: string[], status: Status) =>
      request<BulkResult>("POST", "/api/items/bulk-status", { ids, status }),
    bulkSetTheme: (ids: string[], themeId: number) =>
      request<BulkResult>("POST", "/api/items/bulk-theme", { ids, themeId }),
  },

  records: {
    list: (filters: RecordFilters = {}) =>
      request<{ records: JournalRecord[] }>(
        "GET",
        `/api/records${buildQuery({ year: filters.year, kind: filters.kind, themeId: filters.themeId })}`,
      ).then((r) => r.records),
    create: (input: CreateRecordInput) => request<JournalRecord>("POST", "/api/records", input),
    update: (id: string, input: UpdateRecordInput) =>
      request<JournalRecord>("PATCH", `/api/records/${id}`, input),
    remove: (id: string) => request<void>("DELETE", `/api/records/${id}`),
    // Bulk (v1.6): delete is partial-success; theme is all-or-nothing.
    bulkDelete: (sel: RecordBulkSelection) =>
      request<BulkResult>("POST", "/api/records/bulk-delete", sel),
    bulkSetTheme: (ids: string[], themeId: number) =>
      request<BulkResult>("POST", "/api/records/bulk-theme", { ids, themeId }),
  },

  attachments: {
    upload: (recordId: string, file: File, onProgress?: (p: UploadProgress) => void) =>
      upload<Attachment>(`/api/records/${recordId}/attachments`, file, onProgress),
    /** Persist a new image order; returns the attachments in that order. */
    reorder: (recordId: string, orderedIds: string[]) =>
      request<{ attachments: Attachment[] }>(
        "POST",
        `/api/records/${recordId}/attachments/reorder`,
        { orderedIds },
      ).then((r) => r.attachments),
    remove: (id: string) => request<void>("DELETE", `/api/attachments/${id}`),
    /** Absolute URL for an <img src>, correct even when the API is on another origin. */
    url: (id: string) => `${API_BASE}/api/attachments/${id}`,
  },

  editions: {
    list: () => request<EditionsResponse>("GET", "/api/editions"),
    create: (year: number) => request<Edition>("POST", "/api/editions", { year }),
  },

  wrapped: {
    /** The computed wrapped for a year (default the current edition). The
     *  server tags each scene visible and picks the content state. */
    get: (year?: number) =>
      request<WrappedPayload>("GET", year ? `/api/wrapped?year=${year}` : "/api/wrapped"),
  },

  github: {
    /** The current connection + status (connected/needs_reconnect/disconnected). */
    connection: () => request<GitHubConnection>("GET", "/api/github/connection"),
    /** Start the connect OAuth round-trip; returns the URL to navigate to. */
    connect: () => request<{ authorizeUrl: string }>("POST", "/api/github/connect"),
    /** Sync the given edition's pull requests; 409 needs_reconnect / 429 cooldown. */
    sync: (year: number) => request<SyncResult>("POST", "/api/github/sync", { year }),
    disconnect: () => request<void>("DELETE", "/api/github/connection"),
  },
};
