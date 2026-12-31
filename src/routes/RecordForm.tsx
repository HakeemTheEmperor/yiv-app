import { useEffect, useState } from "react";
import { Button, Dropzone } from "../components";
import {
  useCreateRecord,
  useDeleteRecord,
  useRoadmap,
  useThemes,
  useUpdateRecord,
} from "../api/hooks";
import { useEdition } from "../app/edition";
import type { JournalRecord, RecordDetails, RecordKind } from "../sdk";
import ed from "./editor.module.css";
import styles from "./RecordForm.module.css";

const kindOptions: { value: RecordKind; label: string }[] = [
  { value: "job", label: "Job" },
  { value: "contribution", label: "Contribution" },
  { value: "project", label: "Project" },
];

// The kind-specific `details` (decisions/0012). Kept small and typed per kind;
// only non-empty fields are sent, and prNumber is coerced to a number.
const detailFields: Record<
  RecordKind,
  { key: string; label: string; type?: "number"; placeholder?: string }[]
> = {
  job: [
    { key: "company", label: "Company" },
    { key: "role", label: "Role" },
  ],
  contribution: [
    { key: "repo", label: "Repository", placeholder: "owner/name" },
    { key: "prNumber", label: "PR number", type: "number" },
  ],
  project: [{ key: "stack", label: "Stack", placeholder: "e.g. Go · React" }],
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function defaultDate(year: number, calendarYear: number): string {
  return year === calendarYear ? todayIso() : `${year}-01-01`;
}

function seedDetails(record?: JournalRecord): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(record?.details ?? {})) {
    out[k] = v == null ? "" : String(v);
  }
  return out;
}

// Create or edit a record (decisions/0012). The API fixes `kind`, `occurredOn`,
// and the roadmap link at creation (UpdateRecordInput can't change them), so in
// edit mode those are shown read-only. Once a record exists — freshly created
// or being edited — the image dropzone appears.
export function RecordForm({ record, onClose }: { record?: JournalRecord; onClose: () => void }) {
  const { year, calendarYear } = useEdition();
  const themes = useThemes();
  const roadmap = useRoadmap(year === calendarYear ? undefined : year);
  const create = useCreateRecord();
  const update = useUpdateRecord();
  const del = useDeleteRecord();

  // The persisted record: the one passed in to edit, or the one just created.
  const [created, setCreated] = useState<JournalRecord | null>(null);
  const current = record ?? created;
  const mode = current ? "edit" : "create";

  const [kind, setKind] = useState<RecordKind>(record?.kind ?? "project");
  const [title, setTitle] = useState(record?.title ?? "");
  const [description, setDescription] = useState(record?.description ?? "");
  const [occurredOn, setOccurredOn] = useState(record?.occurredOn ?? defaultDate(year, calendarYear));
  const [endedOn, setEndedOn] = useState(record?.endedOn ?? "");
  const [themeId, setThemeId] = useState(record?.theme ? String(record.theme.id) : "");
  const [url, setUrl] = useState(record?.url ?? "");
  const [roadmapItemId, setRoadmapItemId] = useState(record?.roadmapItemId ?? "");
  const [details, setDetails] = useState<Record<string, string>>(() => seedDetails(record));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const items = roadmap.data?.quarters.flatMap((q) => q.items) ?? [];

  function buildDetails(): RecordDetails | undefined {
    const out: RecordDetails = {};
    for (const f of detailFields[kind]) {
      const v = (details[f.key] ?? "").trim();
      if (v) out[f.key] = f.type === "number" ? Number(v) : v;
    }
    return Object.keys(out).length ? out : undefined;
  }

  const canSubmit = title.trim() !== "" && occurredOn !== "" && !create.isPending && !update.isPending;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    if (mode === "create") {
      create.mutate(
        {
          kind,
          title: title.trim(),
          description: description.trim() || undefined,
          themeId: themeId ? Number(themeId) : undefined,
          url: url.trim() || undefined,
          occurredOn,
          endedOn: endedOn || undefined,
          roadmapItemId: roadmapItemId || undefined,
          details: buildDetails(),
        },
        { onSuccess: (rec) => setCreated(rec) },
      );
    } else {
      update.mutate({
        id: current!.id,
        input: {
          title: title.trim(),
          description: description.trim(),
          themeId: themeId ? Number(themeId) : undefined,
          url: url.trim() || undefined,
          endedOn: endedOn || undefined,
          details: buildDetails(),
        },
      });
    }
  }

  const saveError = (create.error ?? update.error ?? del.error) as Error | null;

  return (
    <div className={styles.backdrop} role="presentation">
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label={mode === "create" ? "Add a record" : "Edit record"}
      >
        <div className={styles.head}>
          <h2 className={styles.title}>{mode === "create" ? "Add a record" : "Edit record"}</h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <form onSubmit={submit} className={styles.body}>
          <div className={ed.row}>
            <div className={ed.field}>
              <label className={ed.label} htmlFor="rec-kind">
                Kind
              </label>
              <select
                id="rec-kind"
                className={ed.select}
                value={kind}
                disabled={mode === "edit"}
                onChange={(e) => setKind(e.target.value as RecordKind)}
              >
                {kindOptions.map((k) => (
                  <option key={k.value} value={k.value}>
                    {k.label}
                  </option>
                ))}
              </select>
            </div>
            <div className={ed.field}>
              <label className={ed.label} htmlFor="rec-occurred">
                Happened on
              </label>
              <input
                id="rec-occurred"
                type="date"
                className={ed.input}
                value={occurredOn}
                disabled={mode === "edit"}
                onChange={(e) => setOccurredOn(e.target.value)}
              />
            </div>
            <div className={ed.field}>
              <label className={ed.label} htmlFor="rec-ended">
                Ended on <span className={styles.optional}>· optional</span>
              </label>
              <input
                id="rec-ended"
                type="date"
                className={ed.input}
                value={endedOn}
                min={occurredOn || undefined}
                onChange={(e) => setEndedOn(e.target.value)}
              />
            </div>
          </div>

          <div className={`${ed.field} ${ed["field--grow"]}`}>
            <label className={ed.label} htmlFor="rec-title">
              Title
            </label>
            <input
              id="rec-title"
              className={ed.input}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What happened?"
              autoFocus
            />
          </div>

          <div className={`${ed.field} ${ed["field--grow"]}`}>
            <label className={ed.label} htmlFor="rec-desc">
              Description <span className={styles.optional}>· optional</span>
            </label>
            <textarea
              id="rec-desc"
              className={ed.input}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className={ed.row}>
            <div className={ed.field}>
              <label className={ed.label} htmlFor="rec-theme">
                Theme <span className={styles.optional}>· optional</span>
              </label>
              <select
                id="rec-theme"
                className={ed.select}
                value={themeId}
                onChange={(e) => setThemeId(e.target.value)}
              >
                <option value="">No theme</option>
                {themes.data?.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div className={`${ed.field} ${ed["field--grow"]}`}>
              <label className={ed.label} htmlFor="rec-url">
                Link <span className={styles.optional}>· optional</span>
              </label>
              <input
                id="rec-url"
                type="url"
                className={ed.input}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://…"
              />
            </div>
          </div>

          {/* Kind-specific details */}
          <div className={ed.row}>
            {detailFields[kind].map((f) => (
              <div key={f.key} className={ed.field}>
                <label className={ed.label} htmlFor={`rec-${f.key}`}>
                  {f.label} <span className={styles.optional}>· optional</span>
                </label>
                <input
                  id={`rec-${f.key}`}
                  type={f.type === "number" ? "number" : "text"}
                  className={ed.input}
                  placeholder={f.placeholder}
                  value={details[f.key] ?? ""}
                  onChange={(e) => setDetails((d) => ({ ...d, [f.key]: e.target.value }))}
                />
              </div>
            ))}
          </div>

          {/* Fulfils picker — links the record to a roadmap item (create-only). */}
          <div className={`${ed.field} ${ed["field--grow"]}`}>
            <label className={ed.label} htmlFor="rec-fulfils">
              Fulfils a roadmap entry <span className={styles.optional}>· optional</span>
            </label>
            <select
              id="rec-fulfils"
              className={ed.select}
              value={roadmapItemId}
              disabled={mode === "edit"}
              onChange={(e) => setRoadmapItemId(e.target.value)}
            >
              <option value="">Nothing on the roadmap</option>
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.title}
                </option>
              ))}
            </select>
            {mode === "edit" && (
              <p className={ed.label}>The kind, date, and roadmap link are fixed once created.</p>
            )}
          </div>

          {saveError && <p className={ed.error}>{saveError.message}</p>}

          <div className={ed.actions}>
            <Button type="submit" variant="primary" disabled={!canSubmit}>
              {create.isPending || update.isPending
                ? "Saving…"
                : mode === "create"
                  ? "Add record"
                  : "Save changes"}
            </Button>
            {mode === "edit" && record && (
              <button
                type="button"
                className={ed.danger}
                onClick={() => del.mutate(current!.id, { onSuccess: onClose })}
                disabled={del.isPending}
              >
                Delete record
              </button>
            )}
            <span className={ed.spacer} />
            <Button type="button" variant="ghost" onClick={onClose}>
              {mode === "edit" ? "Done" : "Cancel"}
            </Button>
          </div>
        </form>

        {/* Images attach to a saved record, so the dropzone appears once one
            exists — straight after create, or when editing. */}
        {current && (
          <div className={styles.images}>
            <span className={styles.imagesHead}>
              Images
              {mode === "edit" && !record && " · record saved — add images below"}
            </span>
            <Dropzone recordId={current.id} attachments={current.attachments} />
          </div>
        )}
      </div>
    </div>
  );
}
