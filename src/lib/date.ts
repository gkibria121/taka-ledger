const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Today's local calendar date as YYYY-MM-DD (safe for date inputs). */
export function todayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Validate that a string is a real YYYY-MM-DD calendar date. */
export function isValidISODate(value: string): boolean {
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const candidate = new Date(Date.UTC(year, month - 1, day));
  return (
    candidate.getUTCFullYear() === year &&
    candidate.getUTCMonth() === month - 1 &&
    candidate.getUTCDate() === day
  );
}

/** Convert a validated YYYY-MM-DD calendar date to a UTC midnight Date for Postgres DATE columns. */
export function isoDateToUTCDate(isoDate: string): Date {
  if (!isValidISODate(isoDate)) {
    throw new Error(`Invalid ISO date: ${isoDate}`);
  }
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

/** Convert a UTC Date from a Postgres DATE column back to a YYYY-MM-DD calendar date. */
export function utcDateToISODate(date: Date): string {
  const year = String(date.getUTCFullYear()).padStart(4, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** True unless both bounds are present and fromDate is after toDate. */
export function isDateRangeValid(fromDate: string, toDate: string): boolean {
  if (!fromDate || !toDate) return true;
  return fromDate <= toDate;
}

/** 2026-12-10 → 10 Dec 2026 */
export function formatDate(date: string): string {
  const [year, month, day] = date.split("-");
  const monthIndex = Number(month) - 1;
  const monthName = MONTHS[monthIndex];
  if (!year || !monthName || !day) return date;
  return `${Number(day)} ${monthName} ${year}`;
}

/** Format an optional [fromDate, toDate] range for headings and exports. */
export function formatDateRange(
  fromDate: string | null,
  toDate: string | null,
): string | null {
  if (fromDate && toDate) {
    return fromDate === toDate
      ? formatDate(fromDate)
      : `${formatDate(fromDate)} to ${formatDate(toDate)}`;
  }
  if (fromDate) return `From ${formatDate(fromDate)}`;
  if (toDate) return `Through ${formatDate(toDate)}`;
  return null;
}
