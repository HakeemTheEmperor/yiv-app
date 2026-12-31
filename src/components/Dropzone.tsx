import { useRef, useState } from "react";
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useDeleteAttachment, useReorderAttachments, useUploadAttachment } from "../api/hooks";
import { yiv, type Attachment } from "../sdk";
import styles from "./Dropzone.module.css";

// Image rules mirror the server (decisions/0011) for a kinder UI; the API
// enforces them too. EXIF is stripped server-side.
const ACCEPT = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PER_RECORD = 12;

interface Upload {
  key: string;
  name: string;
  loaded: number;
  total: number;
  error?: string;
}

// A hand-rolled drag-and-drop dropzone (no new dependency — decisions/0012):
// drop or pick image files, each uploaded through yiv.attachments.upload with a
// progress bar; existing images show as thumbnails you can drag to reorder
// (persisted via the reorder endpoint, decisions/0015) or delete.
export function Dropzone({
  recordId,
  attachments,
}: {
  recordId: string;
  attachments: Attachment[];
}) {
  // Seed from the record and keep a local copy so new uploads/deletes show at
  // once, without waiting on a journal refetch.
  const [items, setItems] = useState<Attachment[]>(
    [...attachments].sort((a, b) => a.sortOrder - b.sortOrder),
  );
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [rejected, setRejected] = useState<string | null>(null);

  const upload = useUploadAttachment();
  const del = useDeleteAttachment();
  const reorder = useReorderAttachments();
  const inputRef = useRef<HTMLInputElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const remaining = MAX_PER_RECORD - items.length - uploads.length;

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((a) => a.id === active.id);
    const newIndex = items.findIndex((a) => a.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const prev = items;
    const next = arrayMove(items, oldIndex, newIndex);
    setItems(next); // optimistic
    reorder.mutate(
      { recordId, orderedIds: next.map((a) => a.id) },
      {
        onSuccess: (list) => setItems([...list].sort((a, b) => a.sortOrder - b.sortOrder)),
        onError: () => setItems(prev),
      },
    );
  }

  function handleFiles(fileList: FileList | null) {
    if (!fileList) return;
    setRejected(null);
    const files = Array.from(fileList);

    for (const file of files) {
      if (items.length + uploads.length >= MAX_PER_RECORD) {
        setRejected(`Up to ${MAX_PER_RECORD} images per record.`);
        break;
      }
      if (!ACCEPT.includes(file.type)) {
        setRejected("Images must be JPEG, PNG, or WebP.");
        continue;
      }
      if (file.size > MAX_BYTES) {
        setRejected("Each image must be 10 MB or smaller.");
        continue;
      }

      const key = `${file.name}-${file.lastModified}-${Math.random().toString(36).slice(2)}`;
      setUploads((u) => [...u, { key, name: file.name, loaded: 0, total: file.size }]);

      upload.mutate(
        {
          recordId,
          file,
          onProgress: (p) =>
            setUploads((u) =>
              u.map((x) => (x.key === key ? { ...x, loaded: p.loaded, total: p.total } : x)),
            ),
        },
        {
          onSuccess: (att) => {
            setItems((list) => [...list, att]);
            setUploads((u) => u.filter((x) => x.key !== key));
          },
          onError: (err) =>
            setUploads((u) =>
              u.map((x) => (x.key === key ? { ...x, error: (err as Error).message } : x)),
            ),
        },
      );
    }
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  }

  function removeImage(id: string) {
    del.mutate(id, { onSuccess: () => setItems((list) => list.filter((a) => a.id !== id)) });
  }

  return (
    <div className={styles.wrap}>
      {items.length > 0 && (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext
            items={items.map((a) => a.id)}
            strategy={horizontalListSortingStrategy}
          >
            <div className={styles.grid}>
              {items.map((a) => (
                <SortableThumb key={a.id} att={a} onRemove={() => removeImage(a.id)} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {uploads.map((u) => (
        <div key={u.key} className={styles.progress}>
          <span className={styles.progressName}>{u.name}</span>
          {u.error ? (
            <span className={styles.progressError}>{u.error}</span>
          ) : (
            <span className={styles.bar} aria-hidden="true">
              <span
                className={styles.barFill}
                style={{ width: `${u.total ? Math.round((u.loaded / u.total) * 100) : 0}%` }}
              />
            </span>
          )}
        </div>
      ))}

      {remaining > 0 ? (
        <div
          className={`${styles.zone} ${dragOver ? styles.zoneOver : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
        >
          <p className={styles.zoneText}>
            Drag images here, or <span className={styles.zoneLink}>browse</span>
          </p>
          <p className={styles.zoneHint}>JPEG, PNG, or WebP · up to 10 MB · {remaining} left</p>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT.join(",")}
            multiple
            className={styles.input}
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
      ) : (
        <p className={styles.zoneHint}>Maximum of {MAX_PER_RECORD} images reached.</p>
      )}

      {rejected && (
        <p className={styles.reject} role="alert">
          {rejected}
        </p>
      )}
    </div>
  );
}

// One reorderable thumbnail. The whole figure is the drag handle; the remove
// button stops the pointer so a click deletes instead of starting a drag.
function SortableThumb({ att, onRemove }: { att: Attachment; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: att.id,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };
  return (
    <figure
      ref={setNodeRef}
      style={style}
      className={styles.thumb}
      {...attributes}
      {...listeners}
    >
      <img src={yiv.attachments.url(att.id)} alt="" loading="lazy" draggable={false} />
      <button
        type="button"
        className={styles.remove}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onRemove}
        aria-label="Remove image"
      >
        ✕
      </button>
    </figure>
  );
}
