// TanStack Query hooks over the yiv SDK. Components use these, never the SDK or
// fetch directly (decisions/0007). Mutations invalidate the roadmap so the view
// reflects writes; cache keys live in `keys`.

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  yiv,
  type CreateItemInput,
  type CreateRecordInput,
  type ItemBulkSelection,
  type MoveItemInput,
  type RecordBulkSelection,
  type RecordFilters,
  type Status,
  type UpdateItemInput,
  type UpdateRecordInput,
  type UploadProgress,
} from "../sdk";

export const keys = {
  me: ["me"] as const,
  themes: ["themes"] as const,
  roadmap: (year?: number) => ["roadmap", year ?? "current"] as const,
  itemUpdates: (id: string) => ["item-updates", id] as const,
  records: (filters?: RecordFilters) => ["records", filters ?? {}] as const,
  editions: ["editions"] as const,
  githubConnection: ["github-connection"] as const,
  wrapped: (year?: number) => ["wrapped", year ?? "current"] as const,
};

// --- queries ----------------------------------------------------------------

export function useMe() {
  return useQuery({ queryKey: keys.me, queryFn: yiv.auth.me, retry: false });
}

export function useThemes() {
  // The theme vocabulary is fixed; cache it for the session.
  return useQuery({ queryKey: keys.themes, queryFn: yiv.themes.list, staleTime: Infinity });
}

export function useRoadmap(year?: number) {
  return useQuery({ queryKey: keys.roadmap(year), queryFn: () => yiv.roadmap.get(year) });
}

export function useItemUpdates(id: string) {
  return useQuery({ queryKey: keys.itemUpdates(id), queryFn: () => yiv.items.updates(id) });
}

export function useRecords(filters: RecordFilters = {}) {
  return useQuery({ queryKey: keys.records(filters), queryFn: () => yiv.records.list(filters) });
}

export function useEditions() {
  return useQuery({ queryKey: keys.editions, queryFn: yiv.editions.list });
}

/** The wrapped for a year (default the current edition). Read-only; keyed by
 *  year so switching editions refetches (v2). */
export function useWrapped(year?: number) {
  return useQuery({ queryKey: keys.wrapped(year), queryFn: () => yiv.wrapped.get(year) });
}

// --- mutations --------------------------------------------------------------

/** Invalidate every roadmap query (any year) after a write. */
function useRoadmapInvalidator() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["roadmap"] });
}

export function useCreateItem() {
  const invalidate = useRoadmapInvalidator();
  return useMutation({
    mutationFn: ({ input, year }: { input: CreateItemInput; year?: number }) =>
      yiv.items.create(input, year),
    onSuccess: invalidate,
  });
}

export function useUpdateItem() {
  const invalidate = useRoadmapInvalidator();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateItemInput }) =>
      yiv.items.update(id, input),
    onSuccess: invalidate,
  });
}

export function useMoveItem() {
  const invalidate = useRoadmapInvalidator();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: MoveItemInput }) =>
      yiv.items.move(id, input),
    onSuccess: invalidate,
  });
}

export function useSetStatus() {
  const invalidate = useRoadmapInvalidator();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: Status }) =>
      yiv.items.setStatus(id, status),
    onSuccess: invalidate,
  });
}

export function useAddNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: string }) => yiv.items.addNote(id, body),
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: ["roadmap"] });
      qc.invalidateQueries({ queryKey: keys.itemUpdates(id) });
    },
  });
}

export function useReorderQuarter() {
  const invalidate = useRoadmapInvalidator();
  return useMutation({
    mutationFn: ({
      quarter,
      orderedIds,
      year,
    }: {
      quarter: number;
      orderedIds: string[];
      year?: number;
    }) => yiv.items.reorder(quarter, orderedIds, year),
    // Resync on settle (success or failure) so a rejected optimistic reorder
    // snaps back to the server's order.
    onSettled: invalidate,
  });
}

export function useDeleteItem() {
  const invalidate = useRoadmapInvalidator();
  return useMutation({
    mutationFn: (id: string) => yiv.items.remove(id),
    onSuccess: invalidate,
  });
}

// --- v1.6: bulk item operations ---------------------------------------------

export function useBulkDeleteItems() {
  const invalidate = useRoadmapInvalidator();
  return useMutation({
    mutationFn: (sel: ItemBulkSelection) => yiv.items.bulkDelete(sel),
    onSuccess: invalidate,
  });
}

export function useBulkSetItemStatus() {
  const invalidate = useRoadmapInvalidator();
  return useMutation({
    mutationFn: ({ ids, status }: { ids: string[]; status: Status }) =>
      yiv.items.bulkSetStatus(ids, status),
    onSuccess: invalidate,
  });
}

export function useBulkSetItemTheme() {
  const invalidate = useRoadmapInvalidator();
  return useMutation({
    mutationFn: ({ ids, themeId }: { ids: string[]; themeId: number }) =>
      yiv.items.bulkSetTheme(ids, themeId),
    onSuccess: invalidate,
  });
}

// --- v1: records, attachments, editions -------------------------------------

/** Invalidate every records (journal) query after a write. */
function useJournalInvalidator() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["records"] });
}

export function useCreateRecord() {
  const invalidate = useJournalInvalidator();
  return useMutation({
    mutationFn: (input: CreateRecordInput) => yiv.records.create(input),
    onSuccess: invalidate,
  });
}

export function useUpdateRecord() {
  const invalidate = useJournalInvalidator();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateRecordInput }) =>
      yiv.records.update(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteRecord() {
  const invalidate = useJournalInvalidator();
  return useMutation({
    mutationFn: (id: string) => yiv.records.remove(id),
    onSuccess: invalidate,
  });
}

// --- v1.6: bulk record operations -------------------------------------------

export function useBulkDeleteRecords() {
  const invalidate = useJournalInvalidator();
  return useMutation({
    mutationFn: (sel: RecordBulkSelection) => yiv.records.bulkDelete(sel),
    onSuccess: invalidate,
  });
}

export function useBulkSetRecordTheme() {
  const invalidate = useJournalInvalidator();
  return useMutation({
    mutationFn: ({ ids, themeId }: { ids: string[]; themeId: number }) =>
      yiv.records.bulkSetTheme(ids, themeId),
    onSuccess: invalidate,
  });
}

export function useUploadAttachment() {
  const invalidate = useJournalInvalidator();
  return useMutation({
    mutationFn: ({
      recordId,
      file,
      onProgress,
    }: {
      recordId: string;
      file: File;
      onProgress?: (p: UploadProgress) => void;
    }) => yiv.attachments.upload(recordId, file, onProgress),
    onSuccess: invalidate,
  });
}

export function useDeleteAttachment() {
  const invalidate = useJournalInvalidator();
  return useMutation({
    mutationFn: (id: string) => yiv.attachments.remove(id),
    onSuccess: invalidate,
  });
}

export function useReorderAttachments() {
  const invalidate = useJournalInvalidator();
  return useMutation({
    mutationFn: ({ recordId, orderedIds }: { recordId: string; orderedIds: string[] }) =>
      yiv.attachments.reorder(recordId, orderedIds),
    // Resync on settle so a rejected optimistic reorder snaps back.
    onSettled: invalidate,
  });
}

export function useCreateEdition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (year: number) => yiv.editions.create(year),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.editions }),
  });
}

// --- v1.5: GitHub sync ------------------------------------------------------

export function useGithubConnection() {
  return useQuery({ queryKey: keys.githubConnection, queryFn: yiv.github.connection });
}

/** Sync the viewed edition; refreshes the journal and the connection status. */
export function useSyncYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (year: number) => yiv.github.sync(year),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["records"] });
      qc.invalidateQueries({ queryKey: keys.githubConnection });
    },
  });
}

export function useDisconnectGithub() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => yiv.github.disconnect(),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.githubConnection }),
  });
}
