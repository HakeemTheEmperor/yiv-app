// The `yiv` client SDK: the single source of HTTP truth (decisions/0007). It
// owns the base URL, credentialed fetch, typed models, and error parsing —
// unwrapping the { error } envelope into a thrown YivError. Components never
// call fetch; TanStack Query hooks (src/api) call these functions.
//
// Base URL: empty by default, so requests are same-origin and the Vite dev
// proxy forwards /api and /auth to the Go server. In prod set VITE_API_BASE_URL
// to the API origin (e.g. https://api.yiv.app).

import type {
  CreateItemInput,
  Item,
  Me,
  MoveItemInput,
  Roadmap,
  Status,
  Theme,
  Update,
  UpdateItemInput,
} from "./types";

export * from "./types";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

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
    create: (input: CreateItemInput) => request<Item>("POST", "/api/items", input),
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
    reorder: (quarter: number, orderedIds: string[]) =>
      request<{ ok: boolean }>("POST", `/api/quarters/${quarter}/reorder`, { orderedIds }),
    remove: (id: string) => request<void>("DELETE", `/api/items/${id}`),
  },
};
