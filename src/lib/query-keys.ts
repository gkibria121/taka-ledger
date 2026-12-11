import type { DateRangeFilter } from "@/types";

export const entryKeys = {
  all: ["entries"] as const,
  list: (filter: DateRangeFilter) =>
    [
      "entries",
      {
        fromDate: filter.fromDate || null,
        toDate: filter.toDate || null,
      },
    ] as const,
};

export const descriptionKeys = {
  all: ["descriptions"] as const,
};
