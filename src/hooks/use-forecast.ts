"use client";

import { useMemo } from "react";
import { buildForecast } from "@/lib/calculations";
import { isDateRangeValid } from "@/lib/date";
import type { DateRangeFilter } from "@/types";
import { useEntries } from "./use-entries";

/** Entries plus the derived forecast view for the selected From / To date range. */
export function useForecast(filter: DateRangeFilter) {
  const isRangeValid = isDateRangeValid(filter.fromDate, filter.toDate);
  const entriesQuery = useEntries(filter, isRangeValid);

  const view = useMemo(
    () =>
      buildForecast(entriesQuery.data?.entries ?? [], {
        fromDate: filter.fromDate || null,
        toDate: filter.toDate || null,
        openingBalance: entriesQuery.data?.openingBalance,
        hasAnyEntries: entriesQuery.data?.hasAnyEntries,
      }),
    [entriesQuery.data, filter.fromDate, filter.toDate],
  );

  return {
    ...entriesQuery,
    view,
    isRangeValid,
  };
}
