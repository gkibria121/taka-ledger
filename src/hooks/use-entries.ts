"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { descriptionKeys, entryKeys } from "@/lib/query-keys";
import { descriptionsService } from "@/services/descriptions.service";
import { entriesService } from "@/services/entries.service";
import type { SaveEntryVariables } from "@/types";

export function useEntries() {
  return useQuery({
    queryKey: entryKeys.all,
    queryFn: () => entriesService.list(),
  });
}

/**
 * Create or update an entry and make sure its description becomes a
 * reusable suggestion for future entries.
 */
export function useSaveEntry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: SaveEntryVariables) => {
      if (variables.mode === "update") {
        const updated = await entriesService.update(variables);
        await descriptionsService.add(variables.title);
        return updated;
      }

      const created = await entriesService.create(variables);
      await descriptionsService.add(variables.title);
      return created;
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
    },
  });
}
