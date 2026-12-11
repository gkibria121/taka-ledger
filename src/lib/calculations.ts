import type {
  DescriptionSummary,
  ForecastEntry,
  ForecastView,
  ScheduleRow,
} from "@/types";

export interface BuildForecastOptions {
  fromDate?: string | null;
  toDate?: string | null;
  /**
   * Optional precomputed opening balance (e.g. summed in PostgreSQL for entries
   * strictly before `fromDate`). When omitted, computed from `entries`.
   */
  openingBalance?: number;
  /** Whether any entries exist in the ledger outside the filtered window. */
  hasAnyEntries?: boolean;
}

export function signedAmount(entry: ForecastEntry): number {
  return entry.type === "inflow" ? entry.amount : -entry.amount;
}

function sortEntries(entries: ForecastEntry[]): ForecastEntry[] {
  return [...entries].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.createdAt - b.createdAt ||
      a.id.localeCompare(b.id),
  );
}

/**
 * Turn entries into the statement-style view used by the UI:
 * opening balance (brought forward from before `fromDate`), running balance
 * rows, totals, and per-description totals.
 */
export function buildForecast(
  entries: ForecastEntry[],
  options: BuildForecastOptions = {},
): ForecastView {
  const fromDate = options.fromDate || null;
  const toDate = options.toDate || null;
  const hasEntries = options.hasAnyEntries ?? entries.length > 0;

  if (fromDate && toDate && fromDate > toDate) {
    return {
      rows: [],
      openingBalance: 0,
      totalInflow: 0,
      totalOutflow: 0,
      totalMovement: 0,
      netPosition: 0,
      byDescription: [],
      fromDate,
      toDate,
      hasOpeningBalance: false,
      hasEntries,
    };
  }

  const sorted = sortEntries(entries);
  const hasOpeningBalance = Boolean(fromDate);

  const openingBalance = hasOpeningBalance
    ? options.openingBalance !== undefined
      ? options.openingBalance
      : sorted.reduce(
          (sum, entry) =>
            fromDate && entry.date < fromDate
              ? sum + signedAmount(entry)
              : sum,
          0,
        )
    : 0;

  const visible = sorted.filter((entry) => {
    if (fromDate && entry.date < fromDate) return false;
    if (toDate && entry.date > toDate) return false;
    return true;
  });

  let balance = openingBalance;
  let totalInflow = 0;
  let totalOutflow = 0;

  const rows: ScheduleRow[] = visible.map((entry) => {
    const signed = signedAmount(entry);
    balance += signed;
    if (entry.type === "inflow") {
      totalInflow += entry.amount;
    } else {
      totalOutflow += entry.amount;
    }
    return { ...entry, signedAmount: signed, balance };
  });

  const grouped = new Map<string, DescriptionSummary>();
  for (const entry of visible) {
    const summary = grouped.get(entry.title) ?? {
      title: entry.title,
      inflow: 0,
      outflow: 0,
      net: 0,
    };
    if (entry.type === "inflow") {
      summary.inflow += entry.amount;
    } else {
      summary.outflow += entry.amount;
    }
    summary.net = summary.inflow - summary.outflow;
    grouped.set(entry.title, summary);
  }

  const byDescription = [...grouped.values()].sort(
    (a, b) =>
      b.inflow + b.outflow - (a.inflow + a.outflow) ||
      a.title.localeCompare(b.title),
  );

  return {
    rows,
    openingBalance,
    totalInflow,
    totalOutflow,
    totalMovement: totalInflow + totalOutflow,
    netPosition: openingBalance + totalInflow - totalOutflow,
    byDescription,
    fromDate,
    toDate,
    hasOpeningBalance,
    hasEntries,
  };
}
