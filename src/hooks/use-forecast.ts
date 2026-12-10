"use client";

import { useMemo } from "react";
import { buildForecast } from "@/lib/calculations";
import { useEntries } from "./use-entries";

/** Entries plus the derived forecast view for the selected month. */
export function useForecast(month: string) {
  const entriesQuery = useEntries();

  const view = useMemo(
    () => buildForecast(entriesQuery.data ?? [], month || null),
    [entriesQuery.data, month],
  );

  return { ...entriesQuery, view };
}
