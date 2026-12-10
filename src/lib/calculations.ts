import type {
  DescriptionSummary,
  ForecastEntry,
  ForecastView,
  ScheduleRow,
} from "@/types";
import { monthOf } from "./date";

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
 * Turn raw entries into the statement-style view used by the UI:
 * opening balance, running balance rows, totals and per-description totals.
 */
export function buildForecast(
  entries: ForecastEntry[],
  month: string | null,
): ForecastView {
  const sorted = sortEntries(entries);
  const selectedMonth = month || null;

  const openingBalance = selectedMonth
    ? sorted.reduce(
        (sum, entry) =>
          monthOf(entry.date) < selectedMonth ? sum + signedAmount(entry) : sum,
        0,
      )
    : 0;

  const visible = selectedMonth
    ? sorted.filter((entry) => monthOf(entry.date) === selectedMonth)
    : sorted;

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
    month: selectedMonth,
    hasEntries: entries.length > 0,
  };
}
