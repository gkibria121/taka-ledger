import { isValidISODate, utcDateToISODate } from "@/lib/date";
import type {
  EntryType,
  ImportEntryInput,
  ImportFormat,
  ParsedImportResult,
  SkippedImportRow,
} from "@/types";

const MAX_TITLE_LENGTH = 120;
const MAX_AMOUNT = 999_999_999_999.99;

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const INFLOW_TYPES = new Set([
  "inflow",
  "in",
  "income",
  "credit",
  "cr",
  "c",
  "deposit",
  "+",
]);

const OUTFLOW_TYPES = new Set([
  "outflow",
  "out",
  "expense",
  "debit",
  "dr",
  "d",
  "withdrawal",
  "-",
]);

const SUMMARY_ROW_TITLES = new Set([
  "balance brought forward",
  "opening balance",
  "total",
  "grand total",
]);

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function toISODateParts(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }
  const iso = `${String(year).padStart(4, "0")}-${pad2(month)}-${pad2(day)}`;
  return isValidISODate(iso) ? iso : null;
}

/**
 * Parse a calendar date from ISO (`2026-12-10`), Taka Ledger export format
 * (`10 Dec 2026`), slash/dash numeric dates (`DD/MM/YYYY` or `YYYY/MM/DD`),
 * JS `Date`, or Excel serial numbers into `YYYY-MM-DD`.
 */
export function parseFlexibleDate(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;

  if (raw instanceof Date) {
    if (Number.isNaN(raw.getTime())) return null;
    return utcDateToISODate(raw);
  }

  if (typeof raw === "number" && Number.isFinite(raw)) {
    // Excel serial date (days since 1899-12-30 UTC for dates after 1900-03-01)
    if (raw >= 20000 && raw <= 100000) {
      const utcMs = Date.UTC(1899, 11, 30) + Math.floor(raw) * 86_400_000;
      return utcDateToISODate(new Date(utcMs));
    }
    return null;
  }

  const text = String(raw).trim();
  if (!text) return null;

  // YYYY-MM-DD (including leading prefix of an ISO timestamp)
  const isoMatch = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/.exec(text);
  if (isoMatch) {
    return toISODateParts(
      Number(isoMatch[1]),
      Number(isoMatch[2]),
      Number(isoMatch[3]),
    );
  }

  // DD Mon YYYY or DD-Mon-YYYY (e.g. "10 Dec 2026" from Taka Ledger exports)
  const dmyTextMatch = /^(\d{1,2})[\s-]+([A-Za-z]+)[\s,-]+(\d{4})$/.exec(text);
  if (dmyTextMatch) {
    const month = MONTH_MAP[dmyTextMatch[2].toLowerCase()];
    if (month) {
      return toISODateParts(
        Number(dmyTextMatch[3]),
        month,
        Number(dmyTextMatch[1]),
      );
    }
  }

  // Mon DD, YYYY (e.g. "Dec 10, 2026")
  const mdyTextMatch = /^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/.exec(text);
  if (mdyTextMatch) {
    const month = MONTH_MAP[mdyTextMatch[1].toLowerCase()];
    if (month) {
      return toISODateParts(
        Number(mdyTextMatch[3]),
        month,
        Number(mdyTextMatch[2]),
      );
    }
  }

  // DD/MM/YYYY or MM/DD/YYYY (defaults to DD/MM/YYYY when both <= 12)
  const slashMatch = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(text);
  if (slashMatch) {
    const first = Number(slashMatch[1]);
    const second = Number(slashMatch[2]);
    const year = Number(slashMatch[3]);
    if (first > 12 && second <= 12) {
      return toISODateParts(year, second, first);
    }
    if (second > 12 && first <= 12) {
      return toISODateParts(year, first, second);
    }
    return toISODateParts(year, second, first);
  }

  return null;
}

/** Parse currency/formatted numeric strings (e.g. "৳1,250.50", "-500") into a finite number. */
export function parseFlexibleAmount(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? Math.round(raw * 100) / 100 : null;
  }

  const text = String(raw).trim();
  if (!text) return null;

  const cleaned = text
    .replace(/\u2212/g, "-")
    .replace(/^(?:BDT|TK|৳|\$)\s*/i, "")
    .replace(/\s*(?:BDT|TK|৳|\$)$/i, "")
    .replace(/,/g, "")
    .replace(/\s+/g, "");

  if (!/^[+-]?\d+(?:\.\d+)?$/.test(cleaned)) return null;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) return null;
  return Math.round(parsed * 100) / 100;
}

export function parseFlexibleType(raw: unknown): EntryType | null {
  if (raw === null || raw === undefined) return null;
  const normalized = String(raw).trim().toLowerCase();
  if (!normalized) return null;
  if (INFLOW_TYPES.has(normalized)) return "inflow";
  if (OUTFLOW_TYPES.has(normalized)) return "outflow";
  return null;
}

function cleanTitle(raw: unknown): string {
  if (raw === null || raw === undefined) return "";
  return String(raw).trim().slice(0, MAX_TITLE_LENGTH);
}

function isPositiveValidAmount(amount: number | null): amount is number {
  return amount !== null && Number.isFinite(amount) && amount > 0 && amount <= MAX_AMOUNT;
}

function isSummaryRow(dateRaw: unknown, title: string): boolean {
  const dateEmpty =
    dateRaw === null || dateRaw === undefined || String(dateRaw).trim() === "";
  return dateEmpty && SUMMARY_ROW_TITLES.has(title.toLowerCase());
}

/** RFC 4180 CSV parser supporting BOM, quoted commas/newlines, and escaped quotes. */
export function parseCsvText(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

interface ColumnMap {
  date: number;
  title: number;
  inflow: number;
  outflow: number;
  type: number;
  amount: number;
}

function normalizeHeader(cell: unknown): string {
  return String(cell ?? "")
    .trim()
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function detectColumns(headerRow: unknown[]): ColumnMap | null {
  const map: ColumnMap = {
    date: -1,
    title: -1,
    inflow: -1,
    outflow: -1,
    type: -1,
    amount: -1,
  };

  headerRow.forEach((cell, index) => {
    const header = normalizeHeader(cell);
    if (!header) return;

    if (
      map.date === -1 &&
      (header === "date" ||
        header === "expected date" ||
        header === "entry date" ||
        header === "transaction date")
    ) {
      map.date = index;
    } else if (
      map.title === -1 &&
      (header === "description" ||
        header === "title" ||
        header === "name" ||
        header === "particulars" ||
        header === "item" ||
        header === "memo" ||
        header === "note")
    ) {
      map.title = index;
    } else if (
      map.inflow === -1 &&
      (header === "inflow" ||
        header === "inflows" ||
        header === "credit" ||
        header === "income" ||
        header === "deposit")
    ) {
      map.inflow = index;
    } else if (
      map.outflow === -1 &&
      (header === "outflow" ||
        header === "outflows" ||
        header === "debit" ||
        header === "expense" ||
        header === "withdrawal")
    ) {
      map.outflow = index;
    } else if (
      map.type === -1 &&
      (header === "type" ||
        header === "entry type" ||
        header === "direction" ||
        header === "kind")
    ) {
      map.type = index;
    } else if (
      map.amount === -1 &&
      (header === "amount" || header === "value" || header === "sum")
    ) {
      map.amount = index;
    }
  });

  const hasAmountColumns =
    map.inflow !== -1 || map.outflow !== -1 || map.amount !== -1;

  if (map.date === -1 || map.title === -1 || !hasAmountColumns) {
    return null;
  }

  return map;
}

function isRowEmpty(row: unknown[]): boolean {
  return row.every(
    (cell) => cell === null || cell === undefined || String(cell).trim() === "",
  );
}

/** Parse a 2D spreadsheet/CSV grid (auto-detecting header row in the first 10 rows). */
export function parseTabularRows(
  rows: unknown[][],
  format: Extract<ImportFormat, "csv" | "xlsx">,
  fileName: string,
): ParsedImportResult {
  let headerIndex = -1;
  let columns: ColumnMap | null = null;

  const scanLimit = Math.min(rows.length, 15);
  for (let i = 0; i < scanLimit; i += 1) {
    const candidate = detectColumns(rows[i]);
    if (candidate) {
      headerIndex = i;
      columns = candidate;
      break;
    }
  }

  if (!columns || headerIndex === -1) {
    throw new Error(
      "Could not find required column headers. Include Date, Description (or Title), and either Inflow/Outflow or Type + Amount columns.",
    );
  }

  const entries: ImportEntryInput[] = [];
  const skipped: SkippedImportRow[] = [];
  let ignoredSummaryRows = 0;

  for (let i = headerIndex + 1; i < rows.length; i += 1) {
    const row = rows[i];
    const rowNumber = i + 1;
    if (!row || isRowEmpty(row)) continue;

    const rawDate = row[columns.date];
    const title = cleanTitle(row[columns.title]);

    if (isSummaryRow(rawDate, title)) {
      ignoredSummaryRows += 1;
      continue;
    }

    const date = parseFlexibleDate(rawDate);
    if (!date) {
      skipped.push({ rowNumber, reason: "Missing or unrecognized date." });
      continue;
    }

    if (!title) {
      skipped.push({ rowNumber, reason: "Missing description." });
      continue;
    }

    // Mode A: Separate Inflow / Outflow columns (matches Taka Ledger CSV/Excel exports)
    if (columns.inflow !== -1 || columns.outflow !== -1) {
      const inflowAmt =
        columns.inflow !== -1 ? parseFlexibleAmount(row[columns.inflow]) : null;
      const outflowAmt =
        columns.outflow !== -1 ? parseFlexibleAmount(row[columns.outflow]) : null;

      let matched = false;
      if (isPositiveValidAmount(inflowAmt)) {
        entries.push({ date, type: "inflow", title, amount: inflowAmt });
        matched = true;
      }
      if (isPositiveValidAmount(outflowAmt)) {
        entries.push({ date, type: "outflow", title, amount: outflowAmt });
        matched = true;
      }

      if (matched) continue;

      // Fallback if the sheet also has a Type + Amount column
      if (columns.amount === -1) {
        skipped.push({
          rowNumber,
          reason: "Enter a positive number in Inflow or Outflow.",
        });
        continue;
      }
    }

    // Mode B/C: Combined Amount column (with optional Type column or signed amount)
    const rawAmount = parseFlexibleAmount(row[columns.amount]);
    if (rawAmount === null || rawAmount === 0) {
      skipped.push({ rowNumber, reason: "Missing or zero amount." });
      continue;
    }

    const explicitType =
      columns.type !== -1 ? parseFlexibleType(row[columns.type]) : null;

    if (columns.type !== -1 && !explicitType) {
      skipped.push({
        rowNumber,
        reason: "Unrecognized entry type (expected inflow or outflow).",
      });
      continue;
    }

    const resolvedType: EntryType =
      explicitType ?? (rawAmount >= 0 ? "inflow" : "outflow");
    const resolvedAmount = Math.abs(rawAmount);

    if (!isPositiveValidAmount(resolvedAmount)) {
      skipped.push({ rowNumber, reason: "Amount is out of allowed range." });
      continue;
    }

    entries.push({
      date,
      type: resolvedType,
      title,
      amount: resolvedAmount,
    });
  }

  return {
    format,
    fileName,
    entries,
    skipped,
    ignoredSummaryRows,
  };
}

/** Parse CSV text directly into validated import entries. */
export function parseCsvImport(
  text: string,
  fileName: string,
): ParsedImportResult {
  const rows = parseCsvText(text);
  return parseTabularRows(rows, "csv", fileName);
}

/**
 * Parse JSON text into validated import entries.
 * Supports top-level arrays or `{ entries | data | rows | items: [...] }`,
 * plus legacy Taka Ledger keys (`type: "c" | "d"`).
 */
export function parseJsonImport(
  text: string,
  fileName: string,
): ParsedImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("Invalid JSON file. Could not parse JSON syntax.");
  }

  let items: unknown[] | null = null;
  if (Array.isArray(parsed)) {
    items = parsed;
  } else if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    const candidate = obj.entries ?? obj.data ?? obj.rows ?? obj.items;
    if (Array.isArray(candidate)) {
      items = candidate;
    }
  }

  if (!items) {
    throw new Error(
      'JSON must be an array of entries or an object with an "entries" array.',
    );
  }

  const entries: ImportEntryInput[] = [];
  const skipped: SkippedImportRow[] = [];
  let ignoredSummaryRows = 0;

  items.forEach((item, index) => {
    const rowNumber = index + 1;
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      skipped.push({ rowNumber, reason: "Item is not an object." });
      return;
    }

    const rec = item as Record<string, unknown>;
    const rawDate =
      rec.date ??
      rec.entryDate ??
      rec.entry_date ??
      rec.expectedDate ??
      rec.expected_date ??
      rec["Expected date"];
    const title = cleanTitle(
      rec.title ??
        rec.description ??
        rec.Description ??
        rec.name ??
        rec.particulars,
    );

    if (isSummaryRow(rawDate, title)) {
      ignoredSummaryRows += 1;
      return;
    }

    const date = parseFlexibleDate(rawDate);
    if (!date) {
      skipped.push({ rowNumber, reason: "Missing or unrecognized date." });
      return;
    }

    if (!title) {
      skipped.push({ rowNumber, reason: "Missing description or title." });
      return;
    }

    const inflowAmt = parseFlexibleAmount(
      rec.inflow ?? rec.Inflow ?? rec["Inflow (BDT)"] ?? rec.credit,
    );
    const outflowAmt = parseFlexibleAmount(
      rec.outflow ?? rec.Outflow ?? rec["Outflow (BDT)"] ?? rec.debit,
    );

    if (isPositiveValidAmount(inflowAmt) || isPositiveValidAmount(outflowAmt)) {
      if (isPositiveValidAmount(inflowAmt)) {
        entries.push({ date, type: "inflow", title, amount: inflowAmt });
      }
      if (isPositiveValidAmount(outflowAmt)) {
        entries.push({ date, type: "outflow", title, amount: outflowAmt });
      }
      return;
    }

    const rawAmount = parseFlexibleAmount(rec.amount ?? rec.Amount ?? rec.value);
    if (rawAmount === null || rawAmount === 0) {
      skipped.push({ rowNumber, reason: "Missing or zero amount." });
      return;
    }

    const rawType = rec.type ?? rec.Type ?? rec.entryType ?? rec.entry_type;
    const explicitType = parseFlexibleType(rawType);
    if (rawType !== undefined && rawType !== null && String(rawType).trim() !== "" && !explicitType) {
      skipped.push({
        rowNumber,
        reason: "Unrecognized entry type (expected inflow or outflow).",
      });
      return;
    }

    const resolvedType: EntryType =
      explicitType ?? (rawAmount >= 0 ? "inflow" : "outflow");
    const resolvedAmount = Math.abs(rawAmount);

    if (!isPositiveValidAmount(resolvedAmount)) {
      skipped.push({ rowNumber, reason: "Amount is out of allowed range." });
      return;
    }

    entries.push({
      date,
      type: resolvedType,
      title,
      amount: resolvedAmount,
    });
  });

  return {
    format: "json",
    fileName,
    entries,
    skipped,
    ignoredSummaryRows,
  };
}
