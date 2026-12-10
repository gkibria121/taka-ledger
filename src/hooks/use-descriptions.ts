"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { descriptionKeys } from "@/lib/query-keys";
import { descriptionsService } from "@/services/descriptions.service";
import { useEntries } from "./use-entries";

export function useDescriptions() {
  return useQuery({
    queryKey: descriptionKeys.all,
    queryFn: () => descriptionsService.list(),
  });
}

/**
 * Description suggestions are the saved descriptions plus every title
 * currently used by an entry.
 */
export function useDescriptionOptions() {
  const descriptionsQuery = useDescriptions();
  const entriesQuery = useEntries();

  const options = useMemo(() => {
    const seen = new Map<string, string>();

    const add = (value: string) => {
      const clean = value.trim();
      const key = clean.toLowerCase();
      if (clean && !seen.has(key)) seen.set(key, clean);
    };

    for (const description of descriptionsQuery.data ?? []) add(description);
    for (const entry of entriesQuery.data ?? []) add(entry.title);

    return [...seen.values()].sort((a, b) => a.localeCompare(b));
  }, [descriptionsQuery.data, entriesQuery.data]);

  return {
    options,
    isLoading: descriptionsQuery.isPending || entriesQuery.isPending,
  };
}
