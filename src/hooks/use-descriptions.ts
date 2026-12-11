"use client";

import { useQuery } from "@tanstack/react-query";
import { descriptionKeys } from "@/lib/query-keys";
import { descriptionsService } from "@/services/descriptions.service";

export function useDescriptions() {
  return useQuery({
    queryKey: descriptionKeys.all,
    queryFn: () => descriptionsService.list(),
  });
}

/**
 * Saved descriptions merged with distinct entry titles on the server so
 * suggestions stay consistent across sessions and survive deletions.
 */
export function useDescriptionOptions() {
  const descriptionsQuery = useDescriptions();

  return {
    options: descriptionsQuery.data ?? [],
    isLoading: descriptionsQuery.isPending,
  };
}
