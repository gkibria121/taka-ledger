export type EntryType = "inflow" | "outflow";

export interface DateRangeFilter {
  /** Inclusive start date: YYYY-MM-DD or empty string */
  fromDate: string;
  /** Inclusive end date: YYYY-MM-DD or empty string */
  toDate: string;
}

export interface ForecastEntry {
  id: string;
  /** ISO calendar date string: YYYY-MM-DD */
  date: string;
  type: EntryType;
  title: string;
  amount: number;
  /** Insertion timestamp (ms), used to keep schedule ordering stable. */
  createdAt: number;
}

export interface EntriesListResponse {
  entries: ForecastEntry[];
  openingBalance: number;
  hasAnyEntries: boolean;
  fromDate: string | null;
  toDate: string | null;
}

export interface CreateEntriesInput {
  dates: string[];
  type: EntryType;
  title: string;
  amount: number;
}

export interface UpdateEntryInput {
  id: string;
  date: string;
  type: EntryType;
  title: string;
  amount: number;
}

export interface ImportEntryInput {
  date: string;
  type: EntryType;
  title: string;
  amount: number;
}

export interface SkippedImportRow {
  rowNumber: number;
  reason: string;
}

export type ImportFormat = "csv" | "json" | "xlsx";

export interface ParsedImportResult {
  format: ImportFormat;
  fileName: string;
  entries: ImportEntryInput[];
  skipped: SkippedImportRow[];
  ignoredSummaryRows: number;
}

export type SaveEntryVariables =
  | ({ mode: "create" } & CreateEntriesInput)
  | ({ mode: "update" } & UpdateEntryInput);

export interface DescriptionSummary {
  title: string;
  inflow: number;
  outflow: number;
  net: number;
}

export interface ScheduleRow extends ForecastEntry {
  signedAmount: number;
  balance: number;
}

export interface ForecastView {
  rows: ScheduleRow[];
  openingBalance: number;
  totalInflow: number;
  totalOutflow: number;
  totalMovement: number;
  netPosition: number;
  byDescription: DescriptionSummary[];
  fromDate: string | null;
  toDate: string | null;
  hasOpeningBalance: boolean;
  hasEntries: boolean;
}
