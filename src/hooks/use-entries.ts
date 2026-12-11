"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { descriptionKeys, entryKeys } from "@/lib/query-keys";
import { entriesService } from "@/services/entries.service";
import type {
  DateRangeFilter,
  ImportEntryInput,
  SaveEntryVariables,
} from "@/types";

export function useEntries(filter: DateRangeFilter, enabled = true) {
  return useQuery({
    queryKey: entryKeys.list(filter),
    queryFn: () => entriesService.list(filter),
    enabled,
    placeholderData: keepPreviousData,
  });
}

/**
 * Create or update an entry. The API route atomically upserts its description
 * so suggestions survive future deletions.
 */
export function useSaveEntry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: SaveEntryVariables) => {
      if (variables.mode === "update") {
        return entriesService.update(variables);
      }
      return entriesService.create(variables);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: entryKeys.all });
      void queryClient.invalidateQueries({ queryKey: descriptionKeys.all });
    },
  });
}

export function useDeleteEntry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => entriesService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: entryKeys.all });
      void queryClient.invalidateQueries({ queryKey: descriptionKeys.all });
    },
  });
}

export function useImportEntries() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (entries: ImportEntryInput[]) =>
      entriesService.importEntries(entries),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: entryKeys.all });
      void queryClient.invalidateQueries({ queryKey: descriptionKeys.all });
    },
  });
}
