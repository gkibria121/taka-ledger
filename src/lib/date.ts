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

/** Today's local date as YYYY-MM-DD (safe for date inputs). */
export function todayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** YYYY-MM portion of an ISO date. */
export function monthOf(date: string): string {
  return date.slice(0, 7);
}

/** 2026-12-10 → 10 Dec 2026 */
export function formatDate(date: string): string {
  const [year, month, day] = date.split("-");
  const monthIndex = Number(month) - 1;
  const monthName = MONTHS[monthIndex];
  if (!year || !monthName || !day) return date;
  return `${Number(day)} ${monthName} ${year}`;
}

/** 2026-12 → Dec 2026 */
export function formatMonth(month: string): string {
  const [year, monthNumber] = month.split("-");
  const monthName = MONTHS[Number(monthNumber) - 1];
  if (!year || !monthName) return month;
  return `${monthName} ${year}`;
}
